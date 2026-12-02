import { computed, ref, shallowRef, watch } from 'vue'
import { productAPI } from '../../api'
import { useProductLabels } from '../../composables/useProduct'
import { useBentoCategories } from './catalogCategories'
import { useLedger } from './ledgerContext'
import { buildCategoryGroups, normalizeCategoryParentId, type PublicCategory } from '../../utils/category'
import { amountToCents } from '../../utils/money'

const CATALOG_PAGE_SIZE = 20

interface StoreProduct {
  id: number
  slug: string
  title?: unknown
  description?: unknown
  images?: string[] | { images: string[] } | null
  category_id?: number
  category?: PublicCategory
  fulfillment_type: string
  price_amount: string
  stock_status?: string
  manual_stock_available?: number
  auto_stock_available?: number
}
function cleanProductText(value: string) {
  if (!/[<&]/.test(value)) return value.trim()
  const template = document.createElement('template')
  template.innerHTML = value
  return template.content.textContent?.trim() || ''
}
export function useLedgerCategories(state = useBentoCategories()) {
  const { getLocalizedText } = useLedger()
  const make = (category: PublicCategory) => ({
    id: category.id,
    slug: category.slug ?? '',
    name: getLocalizedText(category.name) || category.slug || '',
    icon: category.icon ?? '',
    count: Number(state.productCounts.value[category.id] ?? 0),
  })
  const categories = computed(() => buildCategoryGroups(state.categories.value).map(group => ({
    ...make(group), children: group.children.map(make),
  })))
  return { ...state, categories }
}
export function useLedgerCatalog() {
  const { route, router, t, getLocalizedText, toast } = useLedger()
  const { categories, categoriesReady } = useLedgerCategories()
  const labels = useProductLabels()
  const raw = shallowRef<StoreProduct[]>([])
  const total = ref(0)
  const loading = ref(true)
  const activeSlug = computed(() => typeof route.params.slug === 'string' ? route.params.slug : '')
  const category = computed(() => categories.value.flatMap(group => [group, ...group.children]).find(cat => cat.slug === activeSlug.value))
  const searchKeyword = computed(() => String(route.query.q || '').trim())
  const currentCatLabel = computed(() => category.value?.name || t('allList'))
  const catalogOnlyAuto = ref(route.query.auto === '1')
  const sortOptions = ['price-asc', 'price-desc', 'stock']
  const initialSort = String(route.query.sort ?? '')
  const catalogSort = ref(sortOptions.includes(initialSort) ? initialSort : 'default')
  const catalogPage = ref(1)
  function clearSearch() {
    catalogPage.value = 1
    void router.replace({ query: { ...route.query, q: undefined } })
  }
  // The unfiltered home starts immediately, in parallel with the category tree.
  const categoryId = computed(() => activeSlug.value ? category.value?.id ?? (categoriesReady.value ? -1 : null) : 0)
  const customSort = computed(() => catalogSort.value !== 'default')
  const requestPage = computed(() => customSort.value ? 1 : catalogPage.value)
  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / CATALOG_PAGE_SIZE)))
  watch([activeSlug, searchKeyword, catalogOnlyAuto, catalogSort], () => { catalogPage.value = 1 }, { flush: 'sync' })
  watch([categoryId, searchKeyword, catalogOnlyAuto, customSort, requestPage], async ([id, query, auto, sortAll, page], _, cleanup) => {
    let active = true
    cleanup(() => { active = false })
    loading.value = true
    if (id === null) return
    if (id === -1) { raw.value = []; total.value = 0; loading.value = false; return }
    const params = { category_id: id || undefined, search: query || undefined, auto_only: auto ? 1 : undefined,
      sold_out_last: 1, page_size: sortAll ? 100 : CATALOG_PAGE_SIZE }
    try {
      const { data } = await productAPI.list({ ...params, page })
      if (!active) return
      total.value = data.pagination?.total ?? data.data.length
      if (page > totalPages.value) { catalogPage.value = totalPages.value; return }
      const items: StoreProduct[] = [...data.data]
      // Explicit price and quantity sorting uses the public, customer-specific display values.
      if (sortAll) {
        for (let next = 2; next <= (data.pagination?.total_page ?? 1); next++) {
          const response = await productAPI.list({ ...params, page: next })
          if (!active) return
          items.push(...response.data.data)
        }
      }
      raw.value = items
    } catch {
      if (active) { raw.value = []; total.value = 0; toast.error(t('catalogError')) }
    } finally {
      if (active) loading.value = false
    }
  }, { immediate: true })
  const fallbackCategory = computed(() => ({ id: 0, slug: '', name: t('allProducts'), icon: '', count: 0, children: [] }))
  function displayPrice(item: StoreProduct) {
    const price = labels.getCardExclusivePrice(item) ?? (labels.hasPromotionPrice(item) ? labels.getPromotionPriceAmount(item) : item.price_amount)
    return (amountToCents(price) ?? 0) / 100
  }
  function stockRank(item: StoreProduct) {
    if (item.stock_status === 'unlimited') return Number.MAX_SAFE_INTEGER
    return (item.fulfillment_type === 'auto' ? item.auto_stock_available : item.manual_stock_available) ?? 0
  }
  const visible = computed(() => {
    if (!customSort.value) return raw.value
    const sort = catalogSort.value
    const ranked = raw.value.map(item => ({ item, soldOut: Number(labels.isSoldOut(item)),
      value: sort === 'stock' ? stockRank(item) : displayPrice(item) }))
    ranked.sort((a, b) => a.soldOut - b.soldOut || (sort === 'price-asc' ? a.value - b.value : b.value - a.value))
    const offset = (catalogPage.value - 1) * CATALOG_PAGE_SIZE
    return ranked.slice(offset, offset + CATALOG_PAGE_SIZE).map(row => row.item)
  })
  const groups = computed(() => {
    const rows = visible.value.map(item => ({
      id: item.id, slug: item.slug, images: item.images, title: getLocalizedText(item.title) || item.slug,
      desc: cleanProductText(getLocalizedText(item.description)), fulfillment: item.fulfillment_type,
      stock: labels.getStockStatusLabel(item), base_price: displayPrice(item),
      category: categories.value.find(cat => cat.id === normalizeCategoryParentId(item.category?.parent_id) ||
        cat.id === item.category_id || cat.children.some(child => child.id === item.category_id)) ??
        (item.category ? { ...fallbackCategory.value, id: item.category.id, name: getLocalizedText(item.category.name), icon: item.category.icon ?? '' } : fallbackCategory.value),
    }))
    const result: { cat: typeof fallbackCategory.value | typeof categories.value[number]; items: typeof rows }[] = []
    for (const row of rows) {
      const current = result.find(group => group.cat.id === row.category.id)
      if (current) current.items.push(row)
      else result.push({ cat: row.category, items: [row] })
    }
    return result
  })
  return { activeSlug, catalogOnlyAuto, catalogSort, catalogPage, totalPages, searchKeyword, currentCatLabel, groups, total, clearSearch, loading }
}

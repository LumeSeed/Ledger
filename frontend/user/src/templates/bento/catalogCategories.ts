import { inject, provide, ref, shallowRef, type InjectionKey } from 'vue'
import { categoryAPI } from '../../api'
import type { PublicCategory } from '../../utils/category'

type CategoryState = ReturnType<typeof createCategoryState>
const categoryKey: InjectionKey<CategoryState> = Symbol('bentoCatalogCategories')

function createCategoryState() {
  const categories = shallowRef<PublicCategory[]>([])
  const productCounts = shallowRef<Partial<Record<number, number>>>({})
  const categoriesReady = ref(false)
  const categoriesFailed = ref(false)
  const totalProducts = ref<number>()

  const loadCategories = async () => {
    categoriesReady.value = false
    categoriesFailed.value = false
    try {
      const data = await categoryAPI.listWithProductCounts()
      totalProducts.value = data.product_counts?.[0]
      categories.value = data.categories ?? []
      productCounts.value = data.product_counts ?? {}
    } catch {
      categoriesFailed.value = true
    } finally {
      categoriesReady.value = true
    }
  }
  return { categories, productCounts, categoriesReady, categoriesFailed, totalProducts, loadCategories }
}

export function provideBentoCategories() {
  const state = createCategoryState()
  provide(categoryKey, state)
  return state
}

export function useBentoCategories() {
  const state = inject(categoryKey)
  if (!state) throw new Error('Bento layout is required')
  return state
}

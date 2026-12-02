# Ledger

Ledger 是为 Dujiao-Next 制作的数字商品商城前台模板。桌面首页把商品分类、商品清单和游客查单放在同一屏里。商品详情、结账、支付和会员中心沿用 Dujiao-Next 的数据与接口，站长可以在后台切换模板。

[演示地址](https://kaxiaopu.com/) · [安装教程](#安装教程) · [桌面截图](#桌面截图) · [个人中心](#个人中心) · [模板定制](#模板定制)

![Ledger 浅色首页，左侧为分类树，中间为商品清单，右侧为订单速查](docs/screenshots/desktop-light.png)

## 商城功能

| 页面 | 可以做什么 |
| --- | --- |
| 首页与分类 | 搜索分类和商品，筛选自动交付，按价格或库存排序。商品每页最多 20 件，售罄商品排在各自分类末尾。 |
| 商品详情 | 切换 SKU 查看价格和库存。最多 4 个规格时直接点选，超过 4 个时可在下拉框里搜索。详情正文读取后台编辑的商品详情。 |
| 购物车与支付 | 调整数量、立即购买或从购物车结算。优惠码、余额和可用支付渠道由站点配置及订单报价决定。 |
| 博客与文章 | 在页脚「商城 → 博客」浏览和搜索已发布文章，打开正文、封面及关联商品。博客入口跟随后台导航配置。 |
| 订单查询 | 游客用下单邮箱和查单密码查询，可用订单号缩小范围。会员登录后可直接在「我的订单」查看订单及已交付的卡密。 |

顶栏可在「搜商品」和「查订单」间切换，按 `⌘ K` 或 `Ctrl K` 聚焦搜索。界面提供简体中文、繁體中文和 English。主题首次跟随系统外观，手动切换后会记住选择。手机端的商品分类和账户菜单共用左侧抽屉，首页和分类目录另有悬浮查单入口。

## 桌面截图

四张截图均来自安装本仓库源码后的本地演示站，浏览器视口为 **1440 × 900**。上图是浅色首页，以下依次为深色首页、商品规格选择和会员概览。商品和账户均为演示数据。

### 深色首页

![Ledger 深色首页中的商品价格、交付方式和游客查单表单](docs/screenshots/desktop-dark.png)

### 商品详情与规格搜索

![云端笔记团队版的商品详情，展开的下拉框中可搜索六个规格](docs/screenshots/desktop-detail.png)

### 个人中心

![会员概览的桌面侧栏，展示九项菜单、钱包余额与订单统计](docs/screenshots/desktop-me.png)

| 栏目 | 入口 | 栏目 | 入口 |
| --- | --- | --- | --- |
| 概览 | `/me` | 礼品卡兑换 | `/me/gift-cards` |
| 我的订单 | `/me/orders` | 安全中心 | `/me/security` |
| 我的钱包 | `/me/wallet` | API 对接 | `/me/api` |
| 推广返利 | `/me/affiliate` | 资料设置 | `/me/profile` |
| 分销中心 | `/reseller` | | |

分销申请、推广返利和 API 凭证按站点配置及账户权限开放。

## 安装教程

本仓库提供 Vue 组件、后台模板选项以及配套的商品和订单接口改动。安装需要 **Dujiao-Next 源码**。已验证的上游版本为 [dujiao-next/dujiao-next 的 `008eea9` 提交](https://github.com/dujiao-next/dujiao-next/tree/008eea9678317b93abf6a8b58221788db745d2ea)。下列命令适用于 macOS 或 Linux，使用 Git、Python 3、Node.js 24、pnpm 10.34.3 和 Go 1.26.5。

### 1. 准备源码

**全新安装**时，在同一父目录下下载上游源码和 Ledger。保留两个并列目录，后面的相对路径可以直接使用。

```bash
git clone https://github.com/dujiao-next/dujiao-next.git dujiao-next
git -C dujiao-next switch -c ledger-storefront 008eea9678317b93abf6a8b58221788db745d2ea
git clone https://github.com/LumeSeed/Ledger.git Ledger
cd dujiao-next
```

**已有源码**时，先保存当前改动，在现有 Dujiao-Next 仓库新建工作分支，把 Ledger 克隆到相邻目录，然后从第 2 步开始。使用其他上游版本或已有二开的站点，先运行兼容检查。脚本会列出冲突文件。

### 2. 检查并安装模板

在 **Dujiao-Next 根目录**（能看到 `go.mod` 和 `frontend/`）执行以下命令。

```bash
python3 ../Ledger/install.py --check .
python3 ../Ledger/install.py .
```

看到「Ledger 源码已安装」即可构建。相同版本重复运行会提示「Ledger 已安装」。公开名称是 **Ledger**，代码目录和配置值沿用 `bento`。

**已安装首版 Ledger 的站点**可以单独补上博客。在相邻的 Ledger 仓库拉取更新，再从 Dujiao-Next 根目录执行以下命令。两条补丁命令分别检查兼容性和应用改动，随后继续第 3 步构建。

```bash
git -C ../Ledger pull --ff-only
git -C ../Ledger diff 89c6fee909466371607a0fa88ba8e1316612370c HEAD -- frontend/user/src/templates/bento | git apply --check
git -C ../Ledger diff 89c6fee909466371607a0fa88ba8e1316612370c HEAD -- frontend/user/src/templates/bento | git apply
```

### 3. 构建前台、后台和服务端

先运行 `pnpm --version` 确认版本为 `10.34.3`。如果尚未安装，可执行 `npm install --global pnpm@10.34.3`。以下命令均从 Dujiao-Next 根目录开始。

```bash
(cd frontend/user && pnpm install --frozen-lockfile && pnpm run build)
(cd frontend/admin && pnpm install --frozen-lockfile && pnpm run build:fullstack)

mkdir -p internal/web/dist/user internal/web/dist/admin build
cp -R frontend/user/dist/. internal/web/dist/user/
cp -R frontend/admin/dist/. internal/web/dist/admin/
go build -tags release,fullstack -o build/dujiao-next ./cmd/server
```

最终产物是 `build/dujiao-next`，内含前台和后台。后台使用 `build:fullstack` 构建，以便在自定义 `web.admin_path` 下正确加载脚本和样式。

### 4. 启动或部署

- **首次本地预览**：在 Dujiao-Next 根目录执行 `cp config.yml.example config.yml`。在配置中设置独立的 `app.secret_key`、`jwt.secret`、`user_jwt.secret` 和后台入口 `web.admin_path`。仅做本地预览且未运行 Redis 时，将 `redis.enabled` 和 `queue.enabled` 都设为 `false`。执行 `./build/dujiao-next -mode api`，浏览器打开 `http://127.0.0.1:8080`。首次管理员按 `bootstrap` 配置初始化。
- **已有站点或宝塔单文件部署**：在与服务器系统和 CPU 架构一致的环境中完成第 3 步。先备份原程序、数据库及配置，再停止现有服务，用新产物替换服务启动命令所指向的可执行文件，沿用其执行权限、工作目录和启动参数，然后重启服务。站点继续使用原来的 `config.yml`、数据库、上传目录和 Redis 配置。生产环境的队列和支付配置请沿用原站设置。

### 5. 在后台启用 Ledger

1. 登录 Dujiao-Next 后台，打开 **系统设置 → 模板配置 (Template) → 店面模板**。
2. 选择 **Ledger** 并保存。
3. 用新的浏览器窗口打开商城，确认桌面首页显示左侧分类和右侧「订单速查」。如果曾在该浏览器预览其他模板，访问 `/?template=reset` 可清除本机覆盖。

想先看效果时，可在已安装的商城访问 `/?template=ledger`。这个预览设置只作用于当前浏览器。要更换全站模板，在后台选择目标模板并保存即可。

## 源码位置

| 路径 | 用途 |
| --- | --- |
| [模板组件](frontend/user/src/templates/bento/) | 商城外壳、分类和查单、商品详情、结账与个人中心 |
| [宿主集成补丁](integration/dujiao-next.patch) | 后台模板选项、路由、三语文案、分类统计及重复提交订单保护 |
| [安装脚本](install.py) | 检查兼容性并将源码和补丁一起应用到上游项目 |
| [许可证](LICENSE) | GNU General Public License v3，沿用 Dujiao-Next 上游许可证 |

## 模板定制

接受 **二次开发、界面美化和模板定制**。联系时可以附上现有站点、想调整的页面及参考图，方便确认需求。

Telegram： [@kaxiaopu](https://t.me/kaxiaopu)。

import CategoryGrid from '../components/home/CategoryGrid.tsx'
import HeroBanner from '../components/home/HeroBanner.tsx'
import NeedProducts from '../components/home/NeedProducts.tsx'
import NewProducts from '../components/home/NewProducts.tsx'
import OrderSteps from '../components/home/OrderSteps.tsx'
import PantryProducts from '../components/home/PantryProducts.tsx'
import PromoBanners from '../components/home/PromoBanners.tsx'
import QuickLinks from '../components/home/QuickLinks.tsx'
import ShopPromises from '../components/home/ShopPromises.tsx'

// Trang chủ. Mỗi khối là một file trong components/home, muốn đổi thứ tự thì đổi dòng ở đây.
export default function HomePage() {
  return (
    <>
      <title>ECLS | Hỗ trợ Thương mại điện tử và Logistics</title>
      <HeroBanner />
      <div className="mx-auto max-w-6xl px-4">
        <PromoBanners />
        <QuickLinks />
        <NewProducts />
        <PantryProducts />
        <CategoryGrid />
        <OrderSteps />
        <NeedProducts />
        <ShopPromises />
      </div>
    </>
  )
}

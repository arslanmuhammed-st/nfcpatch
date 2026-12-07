import Navbar from '@frontend/components/landing/Navbar'
import HeroShowcase from '@frontend/components/landing/HeroShowcase'
import HowItWorks from '@frontend/components/landing/HowItWorks'
import HardwareGrid from '@frontend/components/landing/HardwareGrid'
import Packages from '@frontend/components/landing/Packages'
import Footer from '@frontend/components/landing/Footer'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#f7f7f9] dark:bg-[#09090b] text-[#111114] dark:text-[#fafafa] flex flex-col transition-colors duration-200">
      <Navbar />
      <main className="flex-1">
        <HeroShowcase />
        <HowItWorks />
        <HardwareGrid />
        <Packages />
      </main>
      <Footer />
    </div>
  )
}

import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "آینه | ۲۰ آزمون خودشناسی",
  description: "آزمون‌های خودشناسی، شخصیت، روابط و رشد فردی با گزارش فارسی و تمرین‌های هفتگی.",
  robots: { index:false,follow:false },
  icons: {icon:"/favicon.svg"},
};
export default function RootLayout({children}:{children:React.ReactNode}){
  return <html lang="fa" dir="rtl"><body>{children}<footer className="foot"><a href="/">آینه · همهٔ آزمون‌ها</a><a href="/privacy">حریم خصوصی و حذف</a><span>نسخهٔ <bdi dir="ltr">8.0</bdi></span></footer></body></html>
}

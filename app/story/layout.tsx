import type { Metadata } from 'next';
export const metadata:Metadata = {
 title:'آینه | تمرین خودشناسی داستانی',
 description:'شش تصویر، داستان‌سازی آزاد و دوازده انتخاب برای تأمل دربارهٔ مضمون‌های داستان‌هایت.',
 robots:{index:false,follow:false},
};
export default function StoryLayout({children}:{children:React.ReactNode}){return children}

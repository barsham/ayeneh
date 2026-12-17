import {byId} from '@/lib/collection';
import {notFound} from 'next/navigation';
import {Short} from '@/app/short';
export default async function Test({params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!byId(id))notFound();return <Short id={id}/>;
}

// The public distribution has no verified identity provider.
// Never trust user identity headers on an unprotected origin.
export const dynamic='force-dynamic';
export async function POST(){return new Response(null,{status:404})}

import application from "vinext/server/fetch-handler";
export default {
  async fetch(...args: Parameters<typeof application.fetch>) {
    const response = await application.fetch(...args);
    const pathname = new URL(args[0].url).pathname;
    if (!pathname.startsWith('/report/') && !pathname.startsWith('/scores/') && !pathname.startsWith('/result/') && !pathname.startsWith('/story-result/')) return response;
    const privateResponse = new Response(response.body, response);
    privateResponse.headers.set('Cache-Control', 'private, no-store, max-age=0');
    privateResponse.headers.set('Pragma', 'no-cache');
    privateResponse.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
    privateResponse.headers.set('Referrer-Policy', 'no-referrer');
    return privateResponse;
  }
};

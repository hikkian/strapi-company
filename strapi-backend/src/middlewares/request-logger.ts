/**
 * Detailed request logger middleware.
 * Logs: method, URL, status code, response time, content-length, IP, user-agent.
 */
export default (_config: unknown, { strapi }: { strapi: any }) => {
  return async (ctx: any, next: () => Promise<void>) => {
    const start = Date.now();
    const { method, url } = ctx.request;
    const ip = ctx.request.ip || ctx.ip || '-';
    const userAgent = ctx.request.header['user-agent'] || '-';

    await next();

    const duration = Date.now() - start;
    const { status } = ctx.response;
    const contentLength = ctx.response.header?.['content-length'] || '-';

    const statusLabel =
      status < 300 ? '✅' : status < 400 ? '↪️' : status < 500 ? '⚠️' : '❌';

    strapi.log.info(
      `${statusLabel} ${method} ${status} ${url} — ${duration}ms | size=${contentLength} | ip=${ip} | ua=${userAgent}`
    );
  };
};

// Runs once per server instance, before it accepts requests.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { bootstrapAdminFromEnv } = await import('./lib/adminBootstrap');
    await bootstrapAdminFromEnv();
  }
}

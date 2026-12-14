export function waitForFonts(timeoutMs: number): Promise<boolean> {
  const timeout = new Promise<boolean>((done) => setTimeout(() => done(false), timeoutMs));
  const ready = document.fonts ? document.fonts.ready.then(() => true) : Promise.resolve(true);

  return Promise.race([ready, timeout]);
}

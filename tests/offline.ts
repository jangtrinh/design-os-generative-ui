/**
 * Import this first in every suite that runs under `npm test`.
 * The composer reads TYPESAFE_API_KEY from the shell and would send test prompts
 * to the paid cloud API, so the key is dropped and every network call is refused.
 */
delete process.env.TYPESAFE_API_KEY;

globalThis.fetch = async (input) => {
  const url = input instanceof Request ? input.url : String(input);
  throw new Error(`Network call blocked in tests: ${url}`);
};

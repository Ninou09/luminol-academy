import { expect, it } from 'vitest';
import { readCrmIntakeReceipt as read } from './crm-intake-receipt';

const body = {
  contract_version: 2,
  ok: true,
  external_id: 'website:enquiry:fixture',
  intake_id: 1,
  task_id: 2,
  replayed: true,
};
it('exact valid receipt stays valid at the exact byte bound', async () => {
  const json = JSON.stringify(body);
  const padded = json + ' '.repeat(2048 - Buffer.byteLength(json));
  expect(await read(new Response(padded))).toEqual({
    kind: 'body',
    value: body,
  });
});
it('oversized declared or actual streamed byte length fails closed', async () => {
  expect(
    await read(new Response('x', { headers: { 'content-length': '2049' } })),
  ).toEqual({ kind: 'invalid' });
  let canceled = false;
  const chunks = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(1024));
      controller.enqueue(new Uint8Array(1025));
    },
    cancel() {
      canceled = true;
    },
  });
  expect(await read(new Response(chunks))).toEqual({ kind: 'invalid' });
  expect(canceled).toBe(true);
});
it('malformed JSON or stream failure preserve uncertain transport path', async () => {
  await expect(read(new Response('{'))).rejects.toBeInstanceOf(SyntaxError);
  const stream = new ReadableStream({
    start(controller) {
      controller.error(new Error('fixture interrupted'));
    },
  });
  await expect(read(new Response(stream))).rejects.toThrow(
    'fixture interrupted',
  );
  expect(await read(new Response(null))).toEqual({ kind: 'invalid' });
});
it('oversize classification does not wait for a stuck cancel promise', async () => {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(2049));
    },
    cancel() {
      return new Promise(() => {});
    },
  });
  expect(await read(new Response(stream))).toEqual({ kind: 'invalid' });
});

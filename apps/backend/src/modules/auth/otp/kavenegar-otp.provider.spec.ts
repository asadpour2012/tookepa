import {
  BadGatewayException,
  InternalServerErrorException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KavenegarOtpProvider } from './kavenegar-otp.provider.js';

describe('KavenegarOtpProvider', () => {
  const fetchMock = vi.fn();
  let provider: KavenegarOtpProvider;

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    process.env.KAVENEGAR_API_KEY = 'test-api-key';
    process.env.KAVENEGAR_SENDER = '10001101011';
    fetchMock.mockReset();
    provider = new KavenegarOtpProvider();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.KAVENEGAR_API_KEY;
    delete process.env.KAVENEGAR_SENDER;
  });

  it('sends an OTP when Kavenegar accepts the request', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ return: { status: 200 } }),
    });

    await expect(
      provider.send('09123456789', '123456'),
    ).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('rejects when Kavenegar configuration is missing', async () => {
    delete process.env.KAVENEGAR_API_KEY;

    await expect(
      provider.send('09123456789', '123456'),
    ).rejects.toBeInstanceOf(InternalServerErrorException);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects when Kavenegar reports an unsuccessful response', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        return: { status: 400, message: 'Rejected' },
      }),
    });

    await expect(
      provider.send('09123456789', '123456'),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });
});

import { describe, it, expect, vi } from 'vitest';
import { TDXApiClient } from '../../src/services/api.js';

describe('TDXApiClient.invoke — typed dynamic dispatch', () => {
  it('dispatches to the named method with positional args', async () => {
    const client = new TDXApiClient('id', 'secret');
    const stub = vi
      .spyOn(client, 'getOperatorInterCity')
      .mockResolvedValue([{ OperatorID: '0001' }] as never);
    const r = await client.invoke('getOperatorInterCity', [{ top: 5 }]);
    expect(stub).toHaveBeenCalledWith({ top: 5 });
    expect(r).toEqual([{ OperatorID: '0001' }]);
  });

  it('passes city + route + opts through in order for multi-arg methods', async () => {
    const client = new TDXApiClient('id', 'secret');
    const stub = vi
      .spyOn(client, 'getEstimatedTimeOfArrivalCityByName')
      .mockResolvedValue([] as never);
    await client.invoke('getEstimatedTimeOfArrivalCityByName', ['Taipei', '307', { top: 1 }]);
    expect(stub).toHaveBeenCalledWith('Taipei', '307', { top: 1 });
  });

  it('throws when the registry method is unknown to the prototype (drift defense)', async () => {
    const client = new TDXApiClient('id', 'secret');
    // Cast through unknown — the runtime guard fires even though the static
    // type forbids unknown method names.
    const fakeMethod = 'getDoesNotExist' as never;
    await expect(client.invoke(fakeMethod, [])).rejects.toThrow(/not implemented on TDXApiClient/);
  });

  it('forwards async rejection from the underlying method', async () => {
    const client = new TDXApiClient('id', 'secret');
    vi.spyOn(client, 'getVehicle').mockRejectedValue(new Error('boom'));
    await expect(client.invoke('getVehicle', [{}])).rejects.toThrow('boom');
  });
});

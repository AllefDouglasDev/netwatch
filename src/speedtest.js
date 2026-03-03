import FastSpeedtest from 'fast-speedtest-api';

const speedtest = new FastSpeedtest({
  token: 'YXNkZmFzZGxmbnNkYWZoYXNkZmhrYWxm',
  verbose: false,
  timeout: 10000,
  https: true,
  urlCount: 5,
  bufferSize: 8,
  unit: FastSpeedtest.UNITS.Mbps
});

export async function runSpeedTest(onProgress) {
  if (onProgress) {
    onProgress({ status: 'download', progress: 0 });
  }

  const downloadSpeed = await speedtest.getSpeed();

  if (onProgress) {
    onProgress({ status: 'download', progress: 1 });
  }

  return {
    download: downloadSpeed.toFixed(2),
    upload: '--',
    ping: '--'
  };
}

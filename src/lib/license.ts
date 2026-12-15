export interface VerifyResult {
  valid: boolean;
  status: 'active' | 'invalid' | 'expired';
  message?: string;
  provider?: 'test' | 'creem' | 'lemonsqueezy';
  instanceId?: string;
}

function getTestKeys(): Set<string> {
  const raw = process.env.MODELPULSE_PRO_TEST_KEYS || '';
  return new Set(
    raw
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
  );
}

async function verifyWithCreem(
  licenseKey: string,
  instanceName: string,
  instanceId?: string,
): Promise<VerifyResult> {
  const apiKey = process.env.CREEM_API_KEY?.trim();
  if (!apiKey) {
    return { valid: false, status: 'invalid', message: '无效的激活码' };
  }

  const baseUrl =
    process.env.CREEM_API_BASE_URL?.trim().replace(/\/+$/, '') ||
    (apiKey.startsWith('creem_test_') ? 'https://test-api.creem.io/v1' : 'https://api.creem.io/v1');

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
  };

  try {
    const endpoint = instanceId ? `${baseUrl}/licenses/validate` : `${baseUrl}/licenses/activate`;
    const payload = instanceId
      ? { key: licenseKey, instance_id: instanceId }
      : { key: licenseKey, instance_name: instanceName };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as {
      status?: string;
      message?: string;
      error?: string;
      instance?: { id?: string; status?: string };
    };

    const keyStatus = (data.status || '').toLowerCase();
    if (keyStatus === 'expired') {
      return { valid: false, status: 'expired', message: '激活码已过期', provider: 'creem' };
    }
    if (keyStatus === 'disabled' || keyStatus === 'revoked') {
      return { valid: false, status: 'invalid', message: '激活码已被停用', provider: 'creem' };
    }
    if (res.ok && (keyStatus === 'active' || data.instance?.status === 'active')) {
      return {
        valid: true,
        status: 'active',
        message: 'Pro 激活成功',
        provider: 'creem',
        instanceId: data.instance?.id,
      };
    }

    return {
      valid: false,
      status: 'invalid',
      message: data.message || data.error || '无效的激活码或已达激活设备上限',
      provider: 'creem',
    };
  } catch {
    return {
      valid: false,
      status: 'invalid',
      message: 'License 服务暂不可用，请稍后重试',
      provider: 'creem',
    };
  }
}

async function verifyWithLemonSqueezy(
  licenseKey: string,
  instanceName: string,
): Promise<VerifyResult> {
  const apiKey = process.env.LEMONSQUEEZY_API_KEY?.trim();
  const expectedStoreId = process.env.LEMONSQUEEZY_STORE_ID?.trim();

  if (!apiKey) {
    return { valid: false, status: 'invalid', message: '无效的激活码' };
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };

  try {
    const validateRes = await fetch('https://api.lemonsqueezy.com/v1/licenses/validate', {
      method: 'POST',
      headers,
      body: JSON.stringify({ license_key: licenseKey }),
    });
    const validateData = (await validateRes.json()) as {
      valid?: boolean;
      error?: string;
      license_key?: { status?: string };
      meta?: { store_id?: number };
    };

    if (expectedStoreId && validateData.meta?.store_id != null) {
      if (String(validateData.meta.store_id) !== expectedStoreId) {
        return { valid: false, status: 'invalid', message: '激活码不属于当前商店' };
      }
    }

    const keyStatus = validateData.license_key?.status;
    if (keyStatus === 'expired') {
      return { valid: false, status: 'expired', message: '激活码已过期' };
    }

    if (validateData.valid && keyStatus === 'active') {
      return { valid: true, status: 'active', message: 'Pro 激活成功' };
    }

    if (keyStatus === 'inactive' && instanceName) {
      const activateRes = await fetch('https://api.lemonsqueezy.com/v1/licenses/activate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          license_key: licenseKey,
          instance_name: instanceName,
        }),
      });
      const activateData = (await activateRes.json()) as {
        activated?: boolean;
        error?: string;
        license_key?: { status?: string };
      };
      if (activateData.activated || activateData.license_key?.status === 'active') {
        return { valid: true, status: 'active', message: 'Pro 激活成功' };
      }
      return {
        valid: false,
        status: 'invalid',
        message: activateData.error || '激活失败，请检查激活次数限制',
      };
    }

    return {
      valid: false,
      status: 'invalid',
      message: validateData.error || '无效的激活码',
    };
  } catch {
    return {
      valid: false,
      status: 'invalid',
      message: 'License 服务暂不可用，请稍后重试',
    };
  }
}

export async function verifyLicenseKey(
  rawLicenseKey: string,
  rawInstanceName?: string,
  rawInstanceId?: string,
): Promise<{ statusCode: number; body: VerifyResult }> {
  const licenseKey = rawLicenseKey.trim();
  const instanceName =
    typeof rawInstanceName === 'string' && rawInstanceName.trim().length > 0
      ? rawInstanceName.trim()
      : 'ModelPulse-macOS';
  const instanceId =
    typeof rawInstanceId === 'string' && rawInstanceId.trim().length > 0
      ? rawInstanceId.trim()
      : undefined;

  if (!licenseKey) {
    return {
      statusCode: 400,
      body: { valid: false, status: 'invalid', message: '请输入激活码' },
    };
  }

  const testKeys = getTestKeys();
  if (testKeys.has(licenseKey)) {
    return {
      statusCode: 200,
      body: { valid: true, status: 'active', message: 'Pro 激活成功', provider: 'test' },
    };
  }

  if (process.env.CREEM_API_KEY?.trim()) {
    const result = await verifyWithCreem(licenseKey, instanceName, instanceId);
    return { statusCode: 200, body: result };
  }

  const result = await verifyWithLemonSqueezy(licenseKey, instanceName);
  return { statusCode: 200, body: result };
}

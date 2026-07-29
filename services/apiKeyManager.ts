export const getStoredApiKeys = (): string[] => {
  try {
    const keys = localStorage.getItem('tcm_api_keys');
    return keys ? JSON.parse(keys) : [];
  } catch {
    return [];
  }
};

export const saveApiKeys = (keys: string[]) => {
  localStorage.setItem('tcm_api_keys', JSON.stringify(keys));
};

export const getActiveApiKey = (): string => {
  const keys = getStoredApiKeys();
  const validKeys = keys.filter(k => k.trim().length > 0);
  
  if (validKeys.length > 0) {
    // Return a random key from the available ones
    // We could use round-robin but Math.random() is simpler and statistically spreads load
    return validKeys[Math.floor(Math.random() * validKeys.length)];
  }
  
  // Fallback to process.env if no keys are configured
  return process.env.API_KEY || '';
};

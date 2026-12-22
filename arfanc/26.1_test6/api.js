const API_BASE = "https://arfan-files-api-v4.val.run";
const STORAGE_KEY = "files_api_key";

async function getApiKey() {
  let apiKey = localStorage.getItem(STORAGE_KEY);
  
  if (!apiKey) {
    window.location.href = "api-config.html";
    throw new Error("API key required, redirecting...");
  }
  
  return apiKey;
}

function clearApiKey() {
  localStorage.removeItem(STORAGE_KEY);
}

async function apiRequest(endpoint, options = {}) {
  const apiKey = await getApiKey();
  const url = `${API_BASE}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers: {
      "X-API-Key": apiKey,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  
  return response;
}

async function listFiles() {
  const response = await apiRequest("/files");
  if (!response.ok) throw new Error(`Failed to list files: ${response.status}`);
  const { data } = await response.json();
  return data;
}

async function readFile(filename) {
  const response = await apiRequest(`/files/${filename}`);
  if (!response.ok) throw new Error(`Failed to read file: ${response.status}`);
  const { data } = await response.json();
  return data;
}

async function createFile(filename, content) {
  const response = await apiRequest("/files", {
    method: "POST",
    body: JSON.stringify({ filename, content }),
  });
  
  if (response.status === 409) throw new Error("File already exists");
  if (!response.ok) throw new Error(`Failed to create file: ${response.status}`);
  
  return response.json();
}

async function updateFile(filename, content) {
  const response = await apiRequest(`/files/${filename}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });
  
  if (response.status === 404) throw new Error("File not found");
  if (!response.ok) throw new Error(`Failed to update file: ${response.status}`);
  
  return response.json();
}

async function deleteFile(filename) {
  const response = await apiRequest(`/files/${filename}`, {
    method: "DELETE",
  });
  
  if (response.status === 404) throw new Error("File not found");
  if (!response.ok) throw new Error(`Failed to delete file: ${response.status}`);
  
  return response.json();
}

async function getVisits() {
  try {
    const file = await readFile('neoApp-visits.json');
    return JSON.parse(file.content);
  } catch (error) {
    return {};
  }
}

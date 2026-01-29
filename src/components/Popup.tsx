import { useEffect, useState } from "react";

type QueryParam = {
  key: string;
  value: string;
};

function Popup() {
  const [params, setParams] = useState<QueryParam[]>([]);
  const [baseUrl, setBaseUrl] = useState("");

  // Load current tab URL
  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.url) return;

      const url = new URL(tab.url);

      setBaseUrl(url.origin + url.pathname);

      const extracted: QueryParam[] = [];
      url.searchParams.forEach((value, key) => {
        extracted.push({ key, value });
      });

      setParams(extracted);
    });
  }, []);

  // Build URL from params
  const buildUrl = (list: QueryParam[]) => {
    const sp = new URLSearchParams();

    list.forEach(({ key, value }) => {
      if (key.trim()) sp.set(key, value);
    });

    return sp.toString()
      ? `${baseUrl}?${sp.toString()}`
      : baseUrl;
  };

  // Live update (no reload)
  const updateParam = (index: number, key: string, value: string) => {
    const copy = [...params];
    copy[index] = { key, value };
    setParams(copy);

    const newUrl = buildUrl(copy);

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.id) return;

      chrome.tabs.sendMessage(tab.id, {
        type: "LIVE_UPDATE_URL",
        url: newUrl
      });
    });
  };

  const addParam = () => {
    setParams([...params, { key: "", value: "" }]);
  };

  // Full reload
  const applyChanges = () => {
    const newUrl = buildUrl(params);

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.id) return;

      chrome.tabs.update(tab.id, { url: newUrl });
    });
  };

  return (
    <div className="w-[340px] p-4 bg-gray-50 text-gray-800">
      <h2 className="text-lg font-semibold mb-1">Query Parameters</h2>
      <p className="text-xs text-gray-500 mb-4 truncate">
        {baseUrl}
      </p>

      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {params.map((param, i) => (
          <div key={i} className="flex gap-2">
            <input
              className="min-w-0 flex-1 truncate rounded-md border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="key"
              value={param.key}
              onChange={(e) =>
                updateParam(i, e.target.value, param.value)
              }
            />
            <input
              className="min-w-0 flex-1 truncate rounded-md border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="value"
              value={param.value}
              onChange={(e) =>
                updateParam(i, param.key, e.target.value)
              }
            />
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center mt-4">
        <button
          onClick={addParam}
          className="text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          + Add param
        </button>

        <button
          onClick={applyChanges}
          className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 active:scale-95 transition"
        >
          Apply
        </button>
      </div>
    </div>
  );
}

export default Popup;

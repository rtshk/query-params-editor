import { useEffect, useState } from "react";

type QueryParam = {
  key: string;
  value: string;
};

function Popup() {
  const [params, setParams] = useState<QueryParam[]>([]);
  const [baseUrl, setBaseUrl] = useState("");
  const [dynamicUrl, setDynamicUrl] = useState("");

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.url) return;

      const url = new URL(tab.url);
      setBaseUrl(url.origin + url.pathname);

      const extracted: QueryParam[] = [];
      url.searchParams.forEach((value, key) =>
        extracted.push({ key, value })
      );

      setParams(extracted);
      setDynamicUrl(tab.url);
    });
  }, []);

  const buildUrl = (list: QueryParam[]) => {
    const sp = new URLSearchParams();
    list.forEach(({ key, value }) => {
      if (key.trim()) sp.set(key, value);
    });
    return sp.toString() ? `${baseUrl}?${sp.toString()}` : baseUrl;
  };

  const updateParam = (index: number, key: string, value: string) => {
    const copy = [...params];
    copy[index] = { key, value };
    setParams(copy);

    const newUrl = buildUrl(copy);
    setDynamicUrl(newUrl);

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.id) return;
      chrome.tabs.sendMessage(tab.id, {
        type: "LIVE_UPDATE_URL",
        url: newUrl,
      });
    });
  };

  const addParam = () => {
    setParams([...params, { key: "", value: "" }]);
  };

  const handleDynamicUrlChange = (url: string) => {
    setDynamicUrl(url);

    try {
      const parsed = new URL(url);
      setBaseUrl(parsed.origin + parsed.pathname);

      const newParams: QueryParam[] = [];
      parsed.searchParams.forEach((value, key) =>
        newParams.push({ key, value })
      );
      setParams(newParams);

      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = tabs[0];
        if (!tab?.id) return;
        chrome.tabs.sendMessage(tab.id, {
          type: "LIVE_UPDATE_URL",
          url,
        });
      });
    } catch {}
  };

  const applyChanges = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.id) return;
      chrome.tabs.update(tab.id, { url: dynamicUrl });
    });
  };

  return (
    <div className="w-[360px] bg-black text-gray-100 font-sans p-4 box-border">
      <h1 className="text-lg font-semibold mb-3 text-white px-1">
        Query Params Editor
      </h1>

      {/* URL textarea */}
      <textarea
        value={dynamicUrl}
        onChange={(e) => handleDynamicUrlChange(e.target.value)}
        rows={5}
        placeholder="Full URL"
        className="
          w-full
          mb-4
          p-2
          bg-gray-800
          border border-gray-700
          text-gray-100
          text-sm
          resize-none
          break-words
          overflow-y-auto
          no-scrollbar
          box-border
          hover:bg-gray-700
          transition
          outline-none
        "
      />

      {/* Key-value list */}
      <div
        className="
          max-h-56
          overflow-y-auto
          no-scrollbar
          px-1
          space-y-2
          box-border
        "
      >
        {params.map((param, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              value={param.key}
              placeholder="key"
              onChange={(e) =>
                updateParam(i, e.target.value, param.value)
              }
              className="
                flex-1
                min-w-0
                p-2
                bg-gray-800
                border border-gray-700
                text-gray-100
                text-sm
                box-border
                hover:bg-gray-700
                transition
                outline-none
              "
            />

            {/* Arrow */}
            <span className="text-gray-500 text-sm select-none">
              →
            </span>

            <input
              value={param.value}
              placeholder="value"
              onChange={(e) =>
                updateParam(i, param.key, e.target.value)
              }
              className="
                flex-1
                min-w-0
                p-2
                bg-gray-800
                border border-gray-700
                text-gray-100
                text-sm
                box-border
                hover:bg-gray-700
                transition
                outline-none
              "
            />
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex justify-between items-center mt-4 px-1">
        <button
          onClick={addParam}
          className="text-sm text-blue-400 hover:text-blue-300 transition"
        >
          + Add param
        </button>

        <button
          onClick={applyChanges}
          className="
            px-4
            py-2
            bg-blue-600
            text-sm
            font-medium
            hover:bg-blue-700
            active:scale-95
            transition
          "
        >
          Apply
        </button>
      </div>
    </div>
  );
}

export default Popup;

import { useState } from 'react';
import { loadSettings, saveSettings, defaultSettings } from '../settings';
import type { AppSettings } from '../settings';

interface FieldDef {
  key: keyof AppSettings;
  label: string;
  description: string;
  placeholder?: string;
  monospace?: boolean;
}

const SECTIONS: { title: string; fields: FieldDef[] }[] = [
  {
    title: 'Orchestrator',
    fields: [
      { key: 'orgName', label: 'Organization Name', description: 'Your UiPath organization name (from the URL).', placeholder: 'e.g. mycompany' },
      { key: 'tenantName', label: 'Tenant Name', description: 'The tenant within your organization.', placeholder: 'e.g. DefaultTenant' },
      { key: 'folderId', label: 'Folder ID', description: 'Orchestrator folder (organization unit) ID for job execution.', placeholder: 'e.g. 1054381' },
      { key: 'bucketId', label: 'Bucket ID', description: 'Storage bucket ID used for uploading files before processing.', placeholder: 'e.g. 119467' },
    ],
  },
  {
    title: 'Agent',
    fields: [
      { key: 'agentProcessKey', label: 'Agent Process Key', description: 'Release key (GUID) of the UiPath Agent that summarizes files.', placeholder: 'e.g. 4e7adf75-40f2-490b-abcb-7966702ac9b4', monospace: true },
      { key: 'robotId', label: 'Robot ID', description: 'Numeric ID of the robot that will run the agent.', placeholder: 'e.g. 670022' },
    ],
  },
];

export function Settings() {
  const [form, setForm] = useState<AppSettings>(loadSettings);
  const [saved, setSaved] = useState(false);

  const handleChange = (key: keyof AppSettings, value: string) => {
    setForm(s => ({ ...s, [key]: value }));
    setSaved(false);
  };

  const handleSave = () => {
    saveSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleReset = () => {
    const defaults = defaultSettings();
    setForm(defaults);
    setSaved(false);
  };

  return (
    <div className="max-w-2xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-400 mt-1">
          Configure your UiPath connection. Values are saved in the browser and override <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded font-mono">.env</code> defaults.
        </p>
      </div>

      <div className="space-y-6">
        {SECTIONS.map(section => (
          <div key={section.title} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Section header */}
            <div className="px-6 py-4 border-b border-gray-50 bg-gray-50/50">
              <h2 className="text-sm font-semibold text-gray-700">{section.title}</h2>
            </div>

            {/* Fields */}
            <div className="divide-y divide-gray-50">
              {section.fields.map(field => (
                <div key={field.key} className="px-6 py-4">
                  <div className="flex items-start gap-6">
                    <div className="w-48 flex-shrink-0 pt-1">
                      <label className="text-sm font-medium text-gray-700 block">{field.label}</label>
                      <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{field.description}</p>
                    </div>
                    <div className="flex-1">
                      <input
                        type="text"
                        value={form[field.key]}
                        onChange={e => handleChange(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className={`w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white text-gray-900 placeholder-gray-300
                          focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-colors
                          ${field.monospace ? 'font-mono text-xs' : ''}`}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 mt-6">
        <button
          onClick={handleSave}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors shadow-sm"
        >
          {saved ? (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Saved
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
              </svg>
              Save Changes
            </>
          )}
        </button>
        <button
          onClick={handleReset}
          className="text-sm text-gray-400 hover:text-gray-600 px-4 py-2.5 rounded-xl hover:bg-gray-100 transition-colors"
        >
          Reset to defaults
        </button>
      </div>
    </div>
  );
}

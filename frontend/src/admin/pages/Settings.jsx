
import { useEffect, useState } from "react";
import {
  Building2,
  Calculator,
  ShoppingCart,
  FileText,
  RefreshCw,
  Save,
  AlertCircle,
  CheckCircle,
  Globe,
  Mail,
  Phone,
  MapPin,
  Hash,
  CreditCard,
} from "lucide-react";

import api from "../../services/api";

const SECTIONS = [
  {
    id: "company",
    title: "Company Profile",
    description: "Manage your business information.",
    icon: Building2,
    fields: [
      {
        key: "company_name",
        label: "Company Name",
        placeholder: "Enter company name",
        type: "text",
        icon: Building2,
      },
      {
        key: "company_email",
        label: "Company Email",
        placeholder: "company@example.com",
        type: "email",
        icon: Mail,
      },
      {
        key: "company_phone",
        label: "Phone Number",
        placeholder: "Enter phone number",
        type: "text",
        icon: Phone,
      },
      {
        key: "company_address",
        label: "Business Address",
        placeholder: "Enter business address",
        type: "textarea",
        icon: MapPin,
      },
      {
        key: "company_website",
        label: "Website",
        placeholder: "https://example.com",
        type: "text",
        icon: Globe,
      },
    ],
  },
  {
    id: "currency",
    title: "Currency & Pricing",
    description: "Configure currency and price formatting.",
    icon: Calculator,
    fields: [
      {
        key: "currency_code",
        label: "Currency Code",
        type: "select",
        options: [
          { label: "GBP - British Pound", value: "GBP" },
          { label: "INR - Indian Rupee", value: "INR" },
          { label: "USD - US Dollar", value: "USD" },
          { label: "EUR - Euro", value: "EUR" },
        ],
      },
      {
        key: "currency_symbol",
        label: "Currency Symbol",
        placeholder: "£",
        type: "text",
      },
      {
        key: "decimal_places",
        label: "Decimal Places",
        type: "select",
        options: [
          { label: "0", value: "0" },
          { label: "2", value: "2" },
          { label: "3", value: "3" },
          { label: "4", value: "4" },
        ],
      },
    ],
  },
  {
    id: "orders",
    title: "Order Settings",
    description: "Configure order numbering and order rules.",
    icon: ShoppingCart,
    fields: [
      {
        key: "order_prefix",
        label: "Order Number Prefix",
        placeholder: "ORD",
        type: "text",
        icon: Hash,
      },
      {
        key: "minimum_order_quantity",
        label: "Default Minimum Order Quantity",
        placeholder: "1",
        type: "number",
        icon: ShoppingCart,
      },
    ],
  },
  {
    id: "invoice",
    title: "Invoice Settings",
    description: "Configure invoice numbering and payment information.",
    icon: FileText,
    fields: [
      {
        key: "invoice_prefix",
        label: "Invoice Number Prefix",
        placeholder: "INV",
        type: "text",
        icon: Hash,
      },
      {
        key: "payment_terms",
        label: "Payment Terms",
        placeholder: "Payment due within 30 days.",
        type: "textarea",
        icon: CreditCard,
      },
      {
        key: "invoice_footer",
        label: "Invoice Footer",
        placeholder: "Thank you for your business.",
        type: "textarea",
        icon: FileText,
      },
    ],
  },
];

function Settings() {
  const [settings, setSettings] = useState({});
  const [originalSettings, setOriginalSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState(null);
  const [activeSection, setActiveSection] = useState("company");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadSettings = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await api.get("/admin/settings");

      const records =
        response.data?.settings ??
        response.data?.data ??
        [];

      const values = {};

      records.forEach((item) => {
        values[item.setting_key] = item.setting_value ?? "";
      });

      setSettings(values);
      setOriginalSettings(values);
    } catch (err) {
      console.error("Settings loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load settings."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const updateValue = (key, value) => {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setMessage("");
  };

  const saveSetting = async (key) => {
    if (settings[key] === undefined) return;

    setSavingKey(key);
    setError("");
    setMessage("");

    try {
      await api.put(
        `/admin/settings/${encodeURIComponent(key)}`,
        {
          setting_value: String(settings[key]),
        }
      );

      setOriginalSettings((current) => ({
        ...current,
        [key]: settings[key],
      }));

      setMessage(`${key.replaceAll("_", " ")} saved successfully.`);
    } catch (err) {
      console.error("Settings save error:", err);

      setError(
        err.response?.data?.message ||
          `Unable to save ${key}.`
      );
    } finally {
      setSavingKey(null);
    }
  };

  const saveSection = async (section) => {
    const changedFields = section.fields.filter(
      (field) =>
        String(settings[field.key] ?? "") !==
        String(originalSettings[field.key] ?? "")
    );

    if (changedFields.length === 0) return;

    setSavingKey(section.id);
    setError("");
    setMessage("");

    try {
      for (const field of changedFields) {
        await api.put(
          `/admin/settings/${encodeURIComponent(field.key)}`,
          {
            setting_value: String(settings[field.key] ?? ""),
          }
        );
      }

      setOriginalSettings((current) => {
        const updated = { ...current };

        changedFields.forEach((field) => {
          updated[field.key] = settings[field.key];
        });

        return updated;
      });

      setMessage(`${section.title} saved successfully.`);
    } catch (err) {
      console.error("Settings save error:", err);

      setError(
        err.response?.data?.message ||
          `Unable to save ${section.title}.`
      );

      await loadSettings();
    } finally {
      setSavingKey(null);
    }
  };

  const hasChanges = (section) =>
    section.fields.some(
      (field) =>
        String(settings[field.key] ?? "") !==
        String(originalSettings[field.key] ?? "")
    );

  const renderField = (field) => {
    const value = settings[field.key] ?? "";

    const inputClass =
      "w-full rounded-lg border border-[#39393F] bg-[#101014] px-4 py-3 text-sm text-white outline-none transition focus:border-[#C8102E]";

    if (field.type === "select") {
      return (
        <select
          value={value}
          onChange={(e) =>
            updateValue(field.key, e.target.value)
          }
          className={inputClass}
        >
          {field.options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              className="bg-[#17171B]"
            >
              {option.label}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === "textarea") {
      return (
        <textarea
          value={value}
          placeholder={field.placeholder}
          rows={3}
          onChange={(e) =>
            updateValue(field.key, e.target.value)
          }
          className={`${inputClass} resize-y`}
        />
      );
    }

    return (
      <input
        type={field.type}
        min={field.type === "number" ? "1" : undefined}
        value={value}
        placeholder={field.placeholder}
        onChange={(e) =>
          updateValue(field.key, e.target.value)
        }
        className={inputClass}
      />
    );
  };

  const currentSection = SECTIONS.find(
    (section) => section.id === activeSection
  );

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="admin-page-heading">
        <div>
          <h1>Settings</h1>
          <p>
            Manage your TEKNEX business configuration and preferences.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSettings}
          disabled={loading || savingKey !== null}
          className="admin-secondary-button flex items-center gap-2"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* ALERTS */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {message && (
        <div className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">
          <CheckCircle size={18} />
          {message}
        </div>
      )}

      {loading ? (
        <div className="admin-panel py-16 text-center text-sm text-gray-400">
          Loading settings...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">

          {/* SETTINGS NAVIGATION */}
          <div className="admin-panel h-fit p-3">
            <p className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-gray-500">
              Configuration
            </p>

            <div className="space-y-1">
              {SECTIONS.map((section) => {
                const Icon = section.icon;
                const active =
                  activeSection === section.id;

                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setActiveSection(section.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold transition ${
                      active
                        ? "bg-[#C8102E]/15 text-[#E11D2E]"
                        : "text-gray-400 hover:bg-[#252529] hover:text-white"
                    }`}
                  >
                    <Icon size={19} />
                    <span>{section.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SETTINGS CONTENT */}
          {currentSection && (
            <div className="admin-panel p-5 sm:p-6">

              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#39393F] pb-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#C8102E]/10 p-3 text-[#E11D2E]">
                    <currentSection.icon size={23} />
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-white">
                      {currentSection.title}
                    </h2>
                    <p className="mt-1 text-xs text-gray-400">
                      {currentSection.description}
                    </p>
                  </div>
                </div>

                <span className="rounded-full border border-[#39393F] px-3 py-1 text-xs text-gray-400">
                  {currentSection.fields.length} Settings
                </span>
              </div>

              <div className="space-y-5">
                {currentSection.fields.map((field) => {
                  const Icon = field.icon;

                  return (
                    <div
                      key={field.key}
                      className="space-y-2"
                    >
                      <label className="flex items-center gap-2 text-sm font-semibold text-gray-200">
                        {Icon && (
                          <Icon
                            size={16}
                            className="text-[#E11D2E]"
                          />
                        )}
                        {field.label}
                      </label>

                      {renderField(field)}

                      <p className="text-xs text-gray-500">
                        Setting key: {field.key}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#39393F] pt-5">
                <p className="text-xs text-gray-500">
                  Changes are saved to your database.
                </p>

                <button
                  type="button"
                  disabled={
                    !hasChanges(currentSection) ||
                    savingKey !== null
                  }
                  onClick={() => saveSection(currentSection)}
                  className="admin-primary-button flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Save size={16} />
                  {savingKey === currentSection.id
                    ? "Saving..."
                    : "Save Changes"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Settings;

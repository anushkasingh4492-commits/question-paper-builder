"use client";

import {
  ChangeEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import DashboardLayout from "@/components/DashboardLayout";

type Alignment = "left" | "center" | "right";

type HeaderItem =
  | "Institute Name"
  | "Header Text"
  | "Paper Title"
  | "Class"
  | "Subject"
  | "Date"
  | "Duration"
  | "Total Marks";

type Template = {
  templateName: string;

  instituteName: string;
  schoolName: string;
  headerText: string;

  headerColor: string;
  headerTextColor: string;
  headerBackgroundColor: string;

  fontFamily: string;
  headingFont: number;
  headerAlignment: Alignment;

  logo: string;
  logoPosition: Alignment | "full";
  logoSize: number;

  questionFont: number;
  questionSpacing: number;
  margin: number;
  questionColor: string;

  footer: string;
  footerFontFamily: string;
  footerFontSize: number;
  footerTextColor: string;
  footerBackgroundColor: string;
  footerAlignment: Alignment;

  spacing: "compact" | "normal" | "wide";

  showMarks: boolean;
  showPageNumbers: boolean;
};

const DEFAULT_HEADER_ORDER: HeaderItem[] = [
  "Institute Name",
  "Header Text",
  "Paper Title",
  "Class",
  "Subject",
  "Date",
  "Duration",
  "Total Marks",
];

const FONT_OPTIONS = [
  "Times New Roman",
  "Arial",
  "Georgia",
  "Verdana",
  "Helvetica",
  "Courier New",
  "Trebuchet MS",
];

const DEFAULT_HEADING_FONT = 24;
const DEFAULT_QUESTION_FONT = 14;
const DEFAULT_FOOTER_FONT = 12;

const DEFAULT_TEMPLATE: Template = {
  templateName: "Default Template",

  instituteName: "ABC Public School",
  schoolName: "ABC Public School",
  headerText: "Question Paper",

  headerColor: "#7a233b",
  headerTextColor: "#2f261f",
  headerBackgroundColor: "#ffffff",

  fontFamily: "Times New Roman",
  headingFont: DEFAULT_HEADING_FONT,
  headerAlignment: "center",

  logo: "",
  logoPosition: "center",
  logoSize: 70,

  questionFont: DEFAULT_QUESTION_FONT,
  questionSpacing: 18,
  margin: 24,
  questionColor: "#2f261f",

  footer: "All the Best!",
  footerFontFamily: "Times New Roman",
  footerFontSize: DEFAULT_FOOTER_FONT,
  footerTextColor: "#6f6257",
  footerBackgroundColor: "#ffffff",
  footerAlignment: "center",

  spacing: "normal",

  showMarks: true,
  showPageNumbers: true,
};

function normalizeTemplate(value: any): Template {
  return {
    ...DEFAULT_TEMPLATE,
    ...(value || {}),
    templateName:
      value?.templateName ||
      DEFAULT_TEMPLATE.templateName,

    instituteName:
      value?.instituteName ??
      value?.schoolName ??
      DEFAULT_TEMPLATE.instituteName,

    schoolName:
      value?.schoolName ??
      value?.instituteName ??
      DEFAULT_TEMPLATE.schoolName,

    headerText:
      value?.headerText ??
      DEFAULT_TEMPLATE.headerText,

    logo:
      typeof value?.logo === "string"
        ? value.logo
        : "",

    logoPosition:
      value?.logoPosition === "left" ||
      value?.logoPosition === "right" ||
      value?.logoPosition === "full"
        ? value.logoPosition
        : "center",

    logoSize:
      typeof value?.logoSize === "number"
        ? value.logoSize
        : DEFAULT_TEMPLATE.logoSize,

    headingFont:
      typeof value?.headingFont === "number"
        ? value.headingFont
        : DEFAULT_HEADING_FONT,

    questionFont:
      typeof value?.questionFont === "number"
        ? value.questionFont
        : DEFAULT_QUESTION_FONT,

    footerFontSize:
      typeof value?.footerFontSize === "number"
        ? value.footerFontSize
        : DEFAULT_FOOTER_FONT,

    questionSpacing:
      typeof value?.questionSpacing === "number"
        ? value.questionSpacing
        : DEFAULT_TEMPLATE.questionSpacing,

    margin:
      typeof value?.margin === "number"
        ? value.margin
        : DEFAULT_TEMPLATE.margin,
  };
}

export default function TemplatesPage() {
  const [todayLabel, setTodayLabel] = useState("");
  useEffect(() => { setTodayLabel(new Date().toLocaleDateString("en-IN")); }, []);
  const [template, setTemplate] =
    useState<Template>(DEFAULT_TEMPLATE);

  const [templateName, setTemplateName] =
    useState("Default Template");

  const [headerOrder, setHeaderOrder] =
    useState<HeaderItem[]>(
      DEFAULT_HEADER_ORDER
    );

  const [presets, setPresets] =
    useState<any[]>([]);

  const logoInputRef =
    useRef<HTMLInputElement | null>(null);

  /*
   * ---------------------------------------------------------
   * LOAD SAVED TEMPLATE
   * ---------------------------------------------------------
   */

  useEffect(() => {
    try {
      const savedTemplate =
        localStorage.getItem(
          "paperTemplate"
        );

      if (savedTemplate) {
        const parsed =
          JSON.parse(savedTemplate);

        const normalized =
          normalizeTemplate(parsed);

        setTemplate(normalized);

        setTemplateName(
          normalized.templateName
        );

        if (
          Array.isArray(
            parsed.headerOrder
          )
        ) {
          setHeaderOrder(
            parsed.headerOrder
          );
        }
      }

      const savedPresets =
        JSON.parse(
          localStorage.getItem(
            "paperPresets"
          ) || "[]"
        );

      if (Array.isArray(savedPresets)) {
        setPresets(savedPresets);
      }
    } catch (error) {
      console.error(
        "Failed to load template:",
        error
      );
    }
  }, []);

  /*
   * ---------------------------------------------------------
   * UPDATE TEMPLATE
   * ---------------------------------------------------------
   */

  function updateTemplate(
    updates: Partial<Template>
  ) {
    setTemplate((current) => ({
      ...current,
      ...updates,
    }));
  }

  /*
   * ---------------------------------------------------------
   * SAVE CURRENT TEMPLATE
   * ---------------------------------------------------------
   */

  function saveCurrentTemplate() {
    try {
      const data = {
        ...template,
        templateName:
          templateName.trim() ||
          "Default Template",
        headerOrder,
      };

      localStorage.setItem(
        "paperTemplate",
        JSON.stringify(data)
      );

      setTemplate(data);

      alert("Template saved successfully!");
    } catch (error) {
      console.error(
        "Failed to save template:",
        error
      );

      alert(
        "Could not save the template."
      );
    }
  }

  /*
   * ---------------------------------------------------------
   * SAVE AS PRESET
   * ---------------------------------------------------------
   */

  function saveAsPreset() {
    const name =
      window.prompt(
        "Enter a name for this preset",
        templateName ||
          "My Question Paper Template"
      );

    if (!name?.trim()) {
      return;
    }

    try {
      const existing =
        JSON.parse(
          localStorage.getItem(
            "paperPresets"
          ) || "[]"
        );

      const preset = {
        id: Date.now(),
        name: name.trim(),
        template: {
          ...template,
          templateName:
            name.trim(),
        },
        headerOrder: [...headerOrder],
      };

      const updated = [
        ...existing,
        preset,
      ];

      localStorage.setItem(
        "paperPresets",
        JSON.stringify(updated)
      );

      setPresets(updated);

      alert("Preset saved successfully!");
    } catch (error) {
      console.error(
        "Failed to save preset:",
        error
      );

      alert(
        "Could not save the preset."
      );
    }
  }

  /*
   * ---------------------------------------------------------
   * LOAD PRESET
   * ---------------------------------------------------------
   */

  function loadPreset(preset: any) {
    if (!preset) return;

    const normalized =
      normalizeTemplate(
        preset.template
      );

    setTemplate(normalized);

    setTemplateName(
      preset.name ||
        normalized.templateName
    );

    if (
      Array.isArray(
        preset.headerOrder
      )
    ) {
      setHeaderOrder(
        preset.headerOrder
      );
    }
  }

  /*
   * ---------------------------------------------------------
   * DELETE PRESET
   * ---------------------------------------------------------
   */

  function deletePreset(id: number) {
    const confirmed =
      window.confirm(
        "Delete this preset?"
      );

    if (!confirmed) return;

    const updated =
      presets.filter(
        (preset) =>
          preset.id !== id
      );

    setPresets(updated);

    localStorage.setItem(
      "paperPresets",
      JSON.stringify(updated)
    );
  }

  /*
   * ---------------------------------------------------------
   * RESET TEMPLATE
   * ---------------------------------------------------------
   */

  function resetTemplate() {
    const confirmed =
      window.confirm(
        "Reset the template to default settings?"
      );

    if (!confirmed) return;

    const fresh = {
      ...DEFAULT_TEMPLATE,
    };

    setTemplate(fresh);

    setTemplateName(
      fresh.templateName
    );

    setHeaderOrder([
      ...DEFAULT_HEADER_ORDER,
    ]);

    localStorage.setItem(
      "paperTemplate",
      JSON.stringify({
        ...fresh,
        headerOrder:
          DEFAULT_HEADER_ORDER,
      })
    );
  }

  /*
   * ---------------------------------------------------------
   * RESET FONTS
   * ---------------------------------------------------------
   */

  function resetHeaderFont() {
    updateTemplate({
      headingFont:
        DEFAULT_HEADING_FONT,
    });
  }

  function resetQuestionFont() {
    updateTemplate({
      questionFont:
        DEFAULT_QUESTION_FONT,
    });
  }

  function resetFooterFont() {
    updateTemplate({
      footerFontSize:
        DEFAULT_FOOTER_FONT,
    });
  }

  /*
   * ---------------------------------------------------------
   * LOGO IMPORT / UPLOAD
   * ---------------------------------------------------------
   */

  function handleLogoUpload(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert(
        "Please upload an image file."
      );
      return;
    }

    const reader =
      new FileReader();

    reader.onload = () => {
      const result =
        reader.result;

      if (
        typeof result !== "string"
      ) {
        return;
      }

      updateTemplate({
        logo: result,
      });
    };

    reader.readAsDataURL(file);
  }

  function removeLogo() {
    updateTemplate({
      logo: "",
    });

    if (logoInputRef.current) {
      logoInputRef.current.value =
        "";
    }
  }

  /*
   * ---------------------------------------------------------
   * AUTO GENERATE COLORS FROM LOGO
   * ---------------------------------------------------------
   */

  function autoGenerateColors() {
    if (!template.logo) {
      alert(
        "Import a logo first."
      );
      return;
    }

    const image =
      new Image();

    image.onload = () => {
      try {
        const canvas =
          document.createElement(
            "canvas"
          );

        const ctx =
          canvas.getContext(
            "2d",
            {
              willReadFrequently:
                true,
            }
          );

        if (!ctx) {
          alert(
            "Unable to read the logo."
          );
          return;
        }

        const size = 100;

        canvas.width = size;
        canvas.height = size;

        ctx.drawImage(
          image,
          0,
          0,
          size,
          size
        );

        const data =
          ctx.getImageData(
            0,
            0,
            size,
            size
          ).data;

        const buckets =
          new Map<
            string,
            number
          >();

        for (
          let i = 0;
          i < data.length;
          i += 4
        ) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          if (a < 120) continue;

          if (
            r > 235 &&
            g > 235 &&
            b > 235
          ) {
            continue;
          }

          const roundedR =
            Math.round(r / 24) * 24;

          const roundedG =
            Math.round(g / 24) * 24;

          const roundedB =
            Math.round(b / 24) * 24;

          const hex =
            "#" +
            [
              roundedR,
              roundedG,
              roundedB,
            ]
              .map((value) =>
                Math.max(
                  0,
                  Math.min(
                    255,
                    value
                  )
                )
                  .toString(16)
                  .padStart(2, "0")
              )
              .join("");

          buckets.set(
            hex,
            (buckets.get(hex) || 0) +
              1
          );
        }

        const sorted =
          Array.from(
            buckets.entries()
          )
            .sort(
              (a, b) =>
                b[1] - a[1]
            )
            .map(
              ([color]) =>
                color
            );

        const primary =
          sorted[0] ||
          "#7a233b";

        const secondary =
          sorted[1] ||
          primary;

        updateTemplate({
          headerColor:
            primary,
          headerTextColor:
            primary,
          footerTextColor:
            secondary,
          headerBackgroundColor:
            "#ffffff",
          footerBackgroundColor:
            "#ffffff",
        });

        alert(
          "Template colors generated from your logo!"
        );
      } catch (error) {
        console.error(
          "Logo color extraction failed:",
          error
        );

        alert(
          "Could not generate colors from this logo."
        );
      }
    };

    image.onerror = () => {
      alert(
        "Could not read the uploaded logo."
      );
    };

    image.src =
      template.logo;
  }

  /*
   * ---------------------------------------------------------
   * HEADER ORDER
   * ---------------------------------------------------------
   */

  function moveHeaderItem(
    index: number,
    direction: -1 | 1
  ) {
    const newOrder =
      [...headerOrder];

    const newIndex =
      index + direction;

    if (
      newIndex < 0 ||
      newIndex >= newOrder.length
    ) {
      return;
    }

    [
      newOrder[index],
      newOrder[newIndex],
    ] = [
      newOrder[newIndex],
      newOrder[index],
    ];

    setHeaderOrder(newOrder);
  }

  /*
   * ---------------------------------------------------------
   * PREVIEW VALUES
   * ---------------------------------------------------------
   */

  const logoAlignmentClass =
    template.logoPosition === "left"
      ? "justify-start"
      : template.logoPosition === "right"
        ? "justify-end"
        : "justify-center";

  const headerAlignmentClass =
    template.headerAlignment ===
    "left"
      ? "text-left"
      : template.headerAlignment ===
          "right"
        ? "text-right"
        : "text-center";

  const footerAlignmentClass =
    template.footerAlignment ===
    "left"
      ? "text-left"
      : template.footerAlignment ===
          "right"
        ? "text-right"
        : "text-center";

  const previewLogoWidth =
    template.logoPosition === "full"
      ? "100%"
      : `${template.logoSize}px`;

  const questionSpacingValue =
    `${template.questionSpacing}px`;

  const pageMarginValue =
    `${template.margin}px`;

  const headerItems = useMemo(
    () => headerOrder,
    [headerOrder]
  );

  /*
   * ---------------------------------------------------------
   * RENDER
   * ---------------------------------------------------------
   */

  return (
    <DashboardLayout>
      <div className="max-w-[1400px] mx-auto pb-10">

        {/* =================================================
            PAGE TITLE
        ================================================= */}

        <div className="mb-6">
          <h1
            style={{
              fontFamily:
                "Source Serif 4, serif",
            }}
            className="text-3xl font-bold text-[var(--color-text)]"
          >
            Templates
          </h1>

          <p className="mt-2 text-sm text-[var(--color-text-muted)]">
            Create and customize reusable
            question paper templates.
          </p>
        </div>

        {/* =================================================
            TEMPLATE NAME + ACTIONS
        ================================================= */}

        <section className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] mb-6">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">

            <div className="flex-1">
              <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">
                Template Name
              </label>

              <input
                value={templateName}
                onChange={(e) => {
                  setTemplateName(
                    e.target.value
                  );

                  updateTemplate({
                    templateName:
                      e.target.value,
                  });
                }}
                placeholder="e.g. CBSE Class 9 Mathematics"
                className="w-full max-w-[650px] rounded-[8px] border border-[var(--color-border)] bg-[var(--color-paper-0)] px-4 py-3 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-brand)]"
              />
            </div>

            <div className="flex flex-wrap gap-3">

              <button
                type="button"
                onClick={
                  saveCurrentTemplate
                }
                className="rounded-[8px] bg-[var(--color-brand)] px-5 py-3 text-sm font-semibold text-white hover:brightness-95 transition"
              >
                Save Template
              </button>

              <button
                type="button"
                onClick={
                  saveAsPreset
                }
                className="rounded-[8px] border border-[var(--color-brand)] px-5 py-3 text-sm font-semibold text-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white transition"
              >
                Save as Preset
              </button>

              <button
                type="button"
                onClick={
                  resetTemplate
                }
                className="rounded-[8px] border border-[var(--color-border)] px-5 py-3 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] transition"
              >
                Reset All
              </button>

            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.85fr] gap-6">

          {/* =================================================
              LEFT — SETTINGS
          ================================================= */}

          <div className="space-y-6">

            {/* =================================================
                HEADER SETTINGS
            ================================================= */}

            <section className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] overflow-hidden">

              <div className="border-b border-[var(--color-border)] px-6 py-5">
                <h2
                  style={{
                    fontFamily:
                      "Source Serif 4, serif",
                  }}
                  className="text-2xl font-bold text-[var(--color-text)]"
                >
                  Header Settings
                </h2>

                <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                  Customize your paper header,
                  institute identity and logo.
                </p>
              </div>

              <div className="p-6 space-y-7">

                {/* Institute Name */}

                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">
                    Institute Name
                  </label>

                  <input
                    value={
                      template.instituteName
                    }
                    onChange={(e) =>
                      updateTemplate({
                        instituteName:
                          e.target.value,
                      })
                    }
                    placeholder="Enter institute name"
                    className="w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-paper-0)] p-3 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-brand)]"
                  />

                  <p className="mt-2 text-xs text-[var(--color-text-muted)]">
                    This is independent from
                    the header text.
                  </p>
                </div>

                {/* Header Text */}

                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">
                    Header Text
                  </label>

                  <input
                    value={
                      template.headerText
                    }
                    onChange={(e) =>
                      updateTemplate({
                        headerText:
                          e.target.value,
                      })
                    }
                    placeholder="e.g. Question Paper"
                    className="w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-paper-0)] p-3 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-brand)]"
                  />
                </div>

                {/* Header Alignment */}

                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-3">
                    Header Alignment
                  </label>

                  <div className="grid grid-cols-3 gap-3">
                    {(
                      [
                        "left",
                        "center",
                        "right",
                      ] as Alignment[]
                    ).map(
                      (alignment) => (
                        <button
                          key={
                            alignment
                          }
                          type="button"
                          onClick={() =>
                            updateTemplate({
                              headerAlignment:
                                alignment,
                            })
                          }
                          className={`rounded-[8px] border px-4 py-3 text-sm font-medium capitalize transition ${
                            template.headerAlignment ===
                            alignment
                              ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white"
                              : "border-[var(--color-border)] bg-white text-[var(--color-text)] hover:border-[var(--color-brand)]"
                          }`}
                        >
                          {alignment}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* =================================================
                    LOGO
                ================================================= */}

                <div>

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">

                    <div>
                      <label className="block text-sm font-semibold text-[var(--color-text)]">
                        Institute Logo
                      </label>

                      <p className="text-xs text-[var(--color-text-muted)] mt-1">
                        Import an image for your
                        paper header.
                      </p>
                    </div>

                    <div className="flex gap-2">

                      <button
                        type="button"
                        onClick={() =>
                          logoInputRef.current?.click()
                        }
                        className="rounded-[8px] bg-[var(--color-brand)] px-4 py-2 text-sm font-semibold text-white hover:brightness-95"
                      >
                        Import Logo
                      </button>

                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                        onChange={
                          handleLogoUpload
                        }
                        className="hidden"
                      />

                    </div>
                  </div>

                  {template.logo ? (
                    <div className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-paper-0)] p-4">

                      {/* Logo preview */}

                      <div
                        className={`flex min-h-[130px] w-full ${logoAlignmentClass}`}
                      >
                        <img
                          src={
                            template.logo
                          }
                          alt="Uploaded institute logo"
                          style={{
                            width:
                              previewLogoWidth,
                            maxWidth:
                              "100%",
                            maxHeight:
                              "130px",
                            objectFit:
                              "contain",
                          }}
                        />
                      </div>

                      {/* Logo alignment */}

                      <div className="mt-5">

                        <label className="block text-sm font-semibold text-[var(--color-text)] mb-3">
                          Logo Alignment
                        </label>

                        <div className="grid grid-cols-3 gap-2">

                          {(
                            [
                              "left",
                              "center",
                              "right",
                            ] as Alignment[]
                          ).map(
                            (position) => (
                              <button
                                key={
                                  position
                                }
                                type="button"
                                onClick={() =>
                                  updateTemplate({
                                    logoPosition:
                                      position,
                                  })
                                }
                                className={`rounded-[8px] border px-3 py-2 text-sm font-semibold capitalize transition ${
                                  template.logoPosition ===
                                  position
                                    ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white"
                                    : "border-[var(--color-border)] bg-white text-[var(--color-text)] hover:border-[var(--color-brand)]"
                                }`}
                              >
                                {position}
                              </button>
                            )
                          )}

                        </div>

                      </div>

                      {/* Full Width */}

                      <button
                        type="button"
                        onClick={() =>
                          updateTemplate({
                            logoPosition:
                              "full",
                          })
                        }
                        className={`mt-2 rounded-[8px] border px-3 py-2 text-sm font-semibold transition ${
                          template.logoPosition ===
                          "full"
                            ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white"
                            : "border-[var(--color-border)] bg-white text-[var(--color-text)] hover:border-[var(--color-brand)]"
                        }`}
                      >
                        Full Width
                      </button>

                      {/* Logo actions */}

                      <div className="mt-4 flex flex-wrap gap-2">

                        <button
                          type="button"
                          onClick={
                            autoGenerateColors
                          }
                          className="rounded-[8px] border border-[var(--color-brand)] px-3 py-2 text-xs font-semibold text-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white transition"
                        >
                          ✨ Auto Generate
                          Colors
                        </button>

                        <button
                          type="button"
                          onClick={
                            removeLogo
                          }
                          className="rounded-[8px] border border-red-300 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          Remove Logo
                        </button>

                      </div>

                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        logoInputRef.current?.click()
                      }
                      className="w-full rounded-[10px] border-2 border-dashed border-[var(--color-border)] p-8 text-center text-sm text-[var(--color-text-muted)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] transition"
                    >
                      Click to import logo
                    </button>
                  )}

                </div>

                {/* Logo Size */}

                {template.logo && (
                  <div>

                    <div className="flex items-center justify-between mb-2">

                      <label className="text-sm font-semibold text-[var(--color-text)]">
                        Logo Size
                      </label>

                      <span className="text-sm font-semibold text-[var(--color-brand)]">
                        {template.logoSize}px
                      </span>

                    </div>

                    <input
                      type="range"
                      min="30"
                      max="180"
                      value={
                        template.logoSize
                      }
                      onChange={(e) =>
                        updateTemplate({
                          logoSize:
                            Number(
                              e.target.value
                            ),
                        })
                      }
                      className="w-full accent-[var(--color-brand)]"
                    />

                  </div>
                )}

                {/* Header Font */}

                <div className="grid md:grid-cols-2 gap-5">

                  <div>
                    <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">
                      Header Font
                    </label>

                    <select
                      value={
                        template.fontFamily
                      }
                      onChange={(e) =>
                        updateTemplate({
                          fontFamily:
                            e.target.value,
                        })
                      }
                      className="w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-paper-0)] p-3 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-brand)]"
                    >
                      {FONT_OPTIONS.map(
                        (font) => (
                          <option
                            key={font}
                            value={font}
                          >
                            {font}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>

                    <div className="flex items-center justify-between mb-2">

                      <label className="text-sm font-semibold text-[var(--color-text)]">
                        Header Font Size
                      </label>

                      <button
                        type="button"
                        onClick={
                          resetHeaderFont
                        }
                        className="text-xs font-semibold text-[var(--color-brand)] hover:underline"
                      >
                        ↺ Reset
                      </button>

                    </div>

                    <div className="flex items-center gap-3">

                      <input
                        type="range"
                        min="16"
                        max="48"
                        value={
                          template.headingFont
                        }
                        onChange={(e) =>
                          updateTemplate({
                            headingFont:
                              Number(
                                e.target.value
                              ),
                          })
                        }
                        className="flex-1 accent-[var(--color-brand)]"
                      />

                      <span className="w-14 text-center text-sm font-semibold">
                        {
                          template.headingFont
                        }px
                      </span>

                    </div>
                  </div>

                </div>

                {/* Header Colors */}

                <div>

                  <div className="flex items-center justify-between mb-3">

                    <label className="text-sm font-semibold text-[var(--color-text)]">
                      Header Colors
                    </label>

                    {template.logo && (
                      <button
                        type="button"
                        onClick={
                          autoGenerateColors
                        }
                        className="rounded-[8px] border border-[var(--color-brand)] px-3 py-2 text-xs font-semibold text-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white transition"
                      >
                        ✨ Auto Generate
                        from Logo
                      </button>
                    )}

                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">

                    <div>
                      <label className="block text-xs text-[var(--color-text-muted)] mb-2">
                        Accent
                      </label>

                      <input
                        type="color"
                        value={
                          template.headerColor
                        }
                        onChange={(e) =>
                          updateTemplate({
                            headerColor:
                              e.target.value,
                          })
                        }
                        className="w-full h-11 rounded-[8px] border border-[var(--color-border)] cursor-pointer"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-[var(--color-text-muted)] mb-2">
                        Text
                      </label>

                      <input
                        type="color"
                        value={
                          template.headerTextColor
                        }
                        onChange={(e) =>
                          updateTemplate({
                            headerTextColor:
                              e.target.value,
                          })
                        }
                        className="w-full h-11 rounded-[8px] border border-[var(--color-border)] cursor-pointer"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-[var(--color-text-muted)] mb-2">
                        Background
                      </label>

                      <input
                        type="color"
                        value={
                          template.headerBackgroundColor
                        }
                        onChange={(e) =>
                          updateTemplate({
                            headerBackgroundColor:
                              e.target.value,
                          })
                        }
                        className="w-full h-11 rounded-[8px] border border-[var(--color-border)] cursor-pointer"
                      />
                    </div>

                  </div>
                </div>

              </div>
            </section>

            {/* =================================================
                HEADER INFORMATION ORDER
            ================================================= */}

            <section className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] overflow-hidden">

              <div className="border-b border-[var(--color-border)] px-6 py-5">

                <h2
                  style={{
                    fontFamily:
                      "Source Serif 4, serif",
                  }}
                  className="text-2xl font-bold text-[var(--color-text)]"
                >
                  Header Information Order
                </h2>

                <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                  Decide which information appears
                  first, second, third, etc.
                </p>

              </div>

              <div className="p-6">

                <div className="space-y-3">

                  {headerItems.map(
                    (item, index) => (
                      <div
                        key={item}
                        className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-paper-0)] p-3"
                      >

                        <div className="flex items-center gap-3">

                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-brand)] text-xs font-bold text-white">
                            {index + 1}
                          </span>

                          <span className="text-sm font-semibold text-[var(--color-text)]">
                            {item}
                          </span>

                        </div>

                        <div className="flex gap-2">

                          <button
                            type="button"
                            disabled={
                              index === 0
                            }
                            onClick={() =>
                              moveHeaderItem(
                                index,
                                -1
                              )
                            }
                            className="rounded-[7px] border border-[var(--color-border)] px-3 py-1.5 text-sm disabled:opacity-30"
                          >
                            ↑
                          </button>

                          <button
                            type="button"
                            disabled={
                              index ===
                              headerItems.length -
                                1
                            }
                            onClick={() =>
                              moveHeaderItem(
                                index,
                                1
                              )
                            }
                            className="rounded-[7px] border border-[var(--color-border)] px-3 py-1.5 text-sm disabled:opacity-30"
                          >
                            ↓
                          </button>

                        </div>

                      </div>
                    )
                  )}

                </div>

                <p className="mt-4 text-xs text-[var(--color-text-muted)]">
                  Use the arrows to move institute name,
                  header text, class, subject and other
                  information wherever you want.
                </p>

              </div>
            </section>

            {/* =================================================
                QUESTION SETTINGS
            ================================================= */}

            <section className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] overflow-hidden">

              <div className="border-b border-[var(--color-border)] px-6 py-5">

                <h2
                  style={{
                    fontFamily:
                      "Source Serif 4, serif",
                  }}
                  className="text-2xl font-bold text-[var(--color-text)]"
                >
                  Question Settings
                </h2>

                <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                  Customize question font, spacing and
                  page margins.
                </p>

              </div>

              <div className="p-6 space-y-7">

                {/* Question font */}

                <div>

                  <div className="flex items-center justify-between mb-2">

                    <label className="text-sm font-semibold text-[var(--color-text)]">
                      Question Font Size
                    </label>

                    <button
                      type="button"
                      onClick={
                        resetQuestionFont
                      }
                      className="text-xs font-semibold text-[var(--color-brand)] hover:underline"
                    >
                      ↺ Reset
                    </button>

                  </div>

                  <div className="flex items-center gap-3">

                    <input
                      type="range"
                      min="10"
                      max="24"
                      value={
                        template.questionFont
                      }
                      onChange={(e) =>
                        updateTemplate({
                          questionFont:
                            Number(
                              e.target.value
                            ),
                        })
                      }
                      className="flex-1 accent-[var(--color-brand)]"
                    />

                    <span className="w-14 text-center text-sm font-semibold">
                      {
                        template.questionFont
                      }px
                    </span>

                  </div>

                </div>

                {/* Question spacing */}

                <div>

                  <div className="flex items-center justify-between mb-2">

                    <label className="text-sm font-semibold text-[var(--color-text)]">
                      Question Spacing
                    </label>

                    <span className="text-sm font-semibold text-[var(--color-brand)]">
                      {
                        template.questionSpacing
                      }px
                    </span>

                  </div>

                  <input
                    type="range"
                    min="8"
                    max="40"
                    value={
                      template.questionSpacing
                    }
                    onChange={(e) =>
                      updateTemplate({
                        questionSpacing:
                          Number(
                            e.target.value
                          ),
                      })
                    }
                    className="w-full accent-[var(--color-brand)]"
                  />

                </div>

                {/* Margin */}

                <div>

                  <div className="flex items-center justify-between mb-2">

                    <label className="text-sm font-semibold text-[var(--color-text)]">
                      Page Margin
                    </label>

                    <span className="text-sm font-semibold text-[var(--color-brand)]">
                      {template.margin}px
                    </span>

                  </div>

                  <input
                    type="range"
                    min="10"
                    max="60"
                    value={
                      template.margin
                    }
                    onChange={(e) =>
                      updateTemplate({
                        margin:
                          Number(
                            e.target.value
                          ),
                      })
                    }
                    className="w-full accent-[var(--color-brand)]"
                  />

                </div>

                {/* Spacing preset */}

                <div>

                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-3">
                    Spacing Preset
                  </label>

                  <div className="grid grid-cols-3 gap-2">

                    {(
                      [
                        "compact",
                        "normal",
                        "wide",
                      ] as const
                    ).map(
                      (spacing) => (
                        <button
                          key={spacing}
                          type="button"
                          onClick={() =>
                            updateTemplate({
                              spacing,
                            })
                          }
                          className={`rounded-[8px] border px-3 py-2 text-sm font-semibold capitalize ${
                            template.spacing ===
                            spacing
                              ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white"
                              : "border-[var(--color-border)] bg-white text-[var(--color-text)]"
                          }`}
                        >
                          {spacing}
                        </button>
                      )
                    )}

                  </div>
                </div>

                {/* Question color */}

                <div>

                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">
                    Question Text Color
                  </label>

                  <input
                    type="color"
                    value={
                      template.questionColor
                    }
                    onChange={(e) =>
                      updateTemplate({
                        questionColor:
                          e.target.value,
                      })
                    }
                    className="w-full h-11 rounded-[8px] border border-[var(--color-border)] cursor-pointer"
                  />

                </div>

                {/* Show marks */}

                <label className="flex items-center gap-3 cursor-pointer">

                  <input
                    type="checkbox"
                    checked={
                      template.showMarks
                    }
                    onChange={(e) =>
                      updateTemplate({
                        showMarks:
                          e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[var(--color-brand)]"
                  />

                  <span className="text-sm font-semibold text-[var(--color-text)]">
                    Show question marks
                  </span>

                </label>

                {/* Page numbers */}

                <label className="flex items-center gap-3 cursor-pointer">

                  <input
                    type="checkbox"
                    checked={
                      template.showPageNumbers
                    }
                    onChange={(e) =>
                      updateTemplate({
                        showPageNumbers:
                          e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[var(--color-brand)]"
                  />

                  <span className="text-sm font-semibold text-[var(--color-text)]">
                    Show page numbers
                  </span>

                </label>

              </div>
            </section>

            {/* =================================================
                FOOTER SETTINGS
            ================================================= */}

            <section className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] overflow-hidden">

              <div className="border-b border-[var(--color-border)] px-6 py-5">

                <h2
                  style={{
                    fontFamily:
                      "Source Serif 4, serif",
                  }}
                  className="text-2xl font-bold text-[var(--color-text)]"
                >
                  Footer Settings
                </h2>

                <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                  Customize the text and appearance
                  at the bottom of the paper.
                </p>

              </div>

              <div className="p-6 space-y-7">

                {/* Footer text */}

                <div>

                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">
                    Footer Text
                  </label>

                  <input
                    value={
                      template.footer
                    }
                    onChange={(e) =>
                      updateTemplate({
                        footer:
                          e.target.value,
                      })
                    }
                    placeholder="e.g. All the Best!"
                    className="w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-paper-0)] p-3 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-brand)]"
                  />

                </div>

                {/* Footer alignment */}

                <div>

                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-3">
                    Footer Alignment
                  </label>

                  <div className="grid grid-cols-3 gap-3">

                    {(
                      [
                        "left",
                        "center",
                        "right",
                      ] as Alignment[]
                    ).map(
                      (alignment) => (
                        <button
                          key={
                            alignment
                          }
                          type="button"
                          onClick={() =>
                            updateTemplate({
                              footerAlignment:
                                alignment,
                            })
                          }
                          className={`rounded-[8px] border px-4 py-3 text-sm font-medium capitalize transition ${
                            template.footerAlignment ===
                            alignment
                              ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white"
                              : "border-[var(--color-border)] bg-white text-[var(--color-text)] hover:border-[var(--color-brand)]"
                          }`}
                        >
                          {alignment}
                        </button>
                      )
                    )}

                  </div>

                </div>

                {/* Footer font */}

                <div className="grid md:grid-cols-2 gap-5">

                  <div>

                    <label className="block text-sm font-semibold text-[var(--color-text)] mb-2">
                      Footer Font
                    </label>

                    <select
                      value={
                        template.footerFontFamily
                      }
                      onChange={(e) =>
                        updateTemplate({
                          footerFontFamily:
                            e.target.value,
                        })
                      }
                      className="w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-paper-0)] p-3 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-brand)]"
                    >
                      {FONT_OPTIONS.map(
                        (font) => (
                          <option
                            key={font}
                            value={font}
                          >
                            {font}
                          </option>
                        )
                      )}
                    </select>

                  </div>

                  <div>

                    <div className="flex items-center justify-between mb-2">

                      <label className="text-sm font-semibold text-[var(--color-text)]">
                        Footer Font Size
                      </label>

                      <button
                        type="button"
                        onClick={
                          resetFooterFont
                        }
                        className="text-xs font-semibold text-[var(--color-brand)] hover:underline"
                      >
                        ↺ Reset
                      </button>

                    </div>

                    <div className="flex items-center gap-3">

                      <input
                        type="range"
                        min="8"
                        max="24"
                        value={
                          template.footerFontSize
                        }
                        onChange={(e) =>
                          updateTemplate({
                            footerFontSize:
                              Number(
                                e.target.value
                              ),
                          })
                        }
                        className="flex-1 accent-[var(--color-brand)]"
                      />

                      <span className="w-14 text-center text-sm font-semibold">
                        {
                          template.footerFontSize
                        }px
                      </span>

                    </div>

                  </div>

                </div>

                {/* Footer colors */}

                <div>

                  <label className="block text-sm font-semibold text-[var(--color-text)] mb-3">
                    Footer Colors
                  </label>

                  <div className="grid sm:grid-cols-2 gap-4">

                    <div>

                      <label className="block text-xs text-[var(--color-text-muted)] mb-2">
                        Text
                      </label>

                      <input
                        type="color"
                        value={
                          template.footerTextColor
                        }
                        onChange={(e) =>
                          updateTemplate({
                            footerTextColor:
                              e.target.value,
                          })
                        }
                        className="w-full h-11 rounded-[8px] border border-[var(--color-border)] cursor-pointer"
                      />

                    </div>

                    <div>

                      <label className="block text-xs text-[var(--color-text-muted)] mb-2">
                        Background
                      </label>

                      <input
                        type="color"
                        value={
                          template.footerBackgroundColor
                        }
                        onChange={(e) =>
                          updateTemplate({
                            footerBackgroundColor:
                              e.target.value,
                          })
                        }
                        className="w-full h-11 rounded-[8px] border border-[var(--color-border)] cursor-pointer"
                      />

                    </div>

                  </div>

                </div>

              </div>
            </section>

            {/* =================================================
                SAVED PRESETS
            ================================================= */}

            <section className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] overflow-hidden">

              <div className="border-b border-[var(--color-border)] px-6 py-5">

                <h2
                  style={{
                    fontFamily:
                      "Source Serif 4, serif",
                  }}
                  className="text-2xl font-bold text-[var(--color-text)]"
                >
                  Saved Presets
                </h2>

                <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                  Reuse your saved institute and
                  paper templates.
                </p>

              </div>

              <div className="p-6">

                {presets.length === 0 ? (
                  <p className="text-sm text-[var(--color-text-muted)]">
                    No saved presets yet.
                  </p>
                ) : (
                  <div className="space-y-3">

                    {presets.map(
                      (preset) => (
                        <div
                          key={
                            preset.id
                          }
                          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-paper-0)] p-4"
                        >

                          <div>

                            <p className="font-semibold text-[var(--color-text)]">
                              {
                                preset.name
                              }
                            </p>

                            <p className="text-xs text-[var(--color-text-muted)] mt-1">
                              Saved template
                            </p>

                          </div>

                          <div className="flex gap-2">

                            <button
                              type="button"
                              onClick={() =>
                                loadPreset(
                                  preset
                                )
                              }
                              className="rounded-[8px] bg-[var(--color-brand)] px-4 py-2 text-xs font-semibold text-white"
                            >
                              Load
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                deletePreset(
                                  preset.id
                                )
                              }
                              className="rounded-[8px] border border-red-300 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                            >
                              Delete
                            </button>

                          </div>

                        </div>
                      )
                    )}

                  </div>
                )}

              </div>
            </section>

          </div>

          {/* =================================================
              RIGHT — LIVE PREVIEW
          ================================================= */}

          <div className="xl:sticky xl:top-6 h-fit">

            <section className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] overflow-hidden">

              <div className="border-b border-[var(--color-border)] px-6 py-5">

                <h2
                  style={{
                    fontFamily:
                      "Source Serif 4, serif",
                  }}
                  className="text-2xl font-bold text-[var(--color-text)]"
                >
                  Live Preview
                </h2>

                <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                  Preview how the template will
                  look on the question paper.
                </p>

              </div>

              <div className="p-5 bg-[var(--color-surface-muted)]">

                <div
                  className="mx-auto w-full max-w-[650px] bg-white shadow-lg"
                  style={{
                    padding:
                      pageMarginValue,
                  }}
                >

                  {/* =========================================
                      HEADER
                  ========================================= */}

                  <div
                    style={{
                      backgroundColor:
                        template.headerBackgroundColor,
                      color:
                        template.headerTextColor,
                      fontFamily:
                        template.fontFamily,
                      textAlign:
                        template.headerAlignment,
                    }}
                    className="border-b-2 pb-5"
                  >

                    {/* Logo */}

                    {template.logo && (
                      <div
                        className={`flex w-full mb-4 ${logoAlignmentClass}`}
                      >
                        <img
                          src={
                            template.logo
                          }
                          alt="Logo"
                          style={{
                            width:
                              previewLogoWidth,
                            maxWidth:
                              "100%",
                            maxHeight:
                              "120px",
                            objectFit:
                              "contain",
                          }}
                        />
                      </div>
                    )}

                    {/* Header information */}

                    <div
                      className={`space-y-2 ${headerAlignmentClass}`}
                    >

                      {headerItems.map(
                        (item) => {

                          if (
                            item ===
                            "Institute Name"
                          ) {
                            return (
                              <div
                                key={
                                  item
                                }
                                style={{
                                  fontSize:
                                    `${template.headingFont}px`,
                                  fontWeight:
                                    700,
                                  color:
                                    template.headerTextColor,
                                }}
                              >
                                {template.instituteName ||
                                  "Institute Name"}
                              </div>
                            );
                          }

                          if (
                            item ===
                            "Header Text"
                          ) {
                            return (
                              <div
                                key={
                                  item
                                }
                                style={{
                                  fontSize:
                                    `${Math.max(
                                      14,
                                      template.headingFont -
                                        4
                                    )}px`,
                                  fontWeight:
                                    600,
                                  color:
                                    template.headerTextColor,
                                }}
                              >
                                {template.headerText ||
                                  "Header Text"}
                              </div>
                            );
                          }

                          if (
                            item ===
                            "Paper Title"
                          ) {
                            return (
                              <div
                                key={
                                  item
                                }
                                className="text-base font-semibold"
                              >
                                Class IX Mathematics
                                Question Paper
                              </div>
                            );
                          }

                          if (
                            item ===
                            "Class"
                          ) {
                            return (
                              <div
                                key={
                                  item
                                }
                                className="text-sm"
                              >
                                Class: Class IX
                              </div>
                            );
                          }

                          if (
                            item ===
                            "Subject"
                          ) {
                            return (
                              <div
                                key={
                                  item
                                }
                                className="text-sm"
                              >
                                Subject: Mathematics
                              </div>
                            );
                          }

                          if (
                            item ===
                            "Date"
                          ) {
                            return (
                              <div
                                key={
                                  item
                                }
                                className="text-sm"
                              >
                                Date: {todayLabel || "—"}
                              </div>
                            );
                          }

                          if (
                            item ===
                            "Duration"
                          ) {
                            return (
                              <div
                                key={
                                  item
                                }
                                className="text-sm"
                              >
                                Duration: 1 Hour
                              </div>
                            );
                          }

                          if (
                            item ===
                            "Total Marks"
                          ) {
                            return (
                              <div
                                key={
                                  item
                                }
                                className="text-sm font-semibold"
                              >
                                Total Marks: 20
                              </div>
                            );
                          }

                          return null;
                        }
                      )}

                    </div>

                  </div>

                  {/* =========================================
                      QUESTION PREVIEW
                  ========================================= */}

                  <div
                    className="py-6"
                    style={{
                      fontFamily:
                        template.fontFamily,
                      color:
                        template.questionColor,
                      fontSize:
                        `${template.questionFont}px`,
                    }}
                  >

                    <div
                      style={{
                        marginBottom:
                          questionSpacingValue,
                      }}
                    >
                      <strong>
                        Q1.
                      </strong>{" "}
                      If the side of a square
                      is 5 cm, what is its area?
                    </div>

                    <div
                      style={{
                        marginBottom:
                          questionSpacingValue,
                      }}
                    >
                      <strong>
                        Q2.
                      </strong>{" "}
                      Solve the following equation
                      and show all necessary steps.
                    </div>

                    <div
                      style={{
                        marginBottom:
                          questionSpacingValue,
                      }}
                    >
                      <strong>
                        Q3.
                      </strong>{" "}
                      Explain the concept in your
                      own words.
                    </div>

                  </div>

                  {/* =========================================
                      FOOTER
                  ========================================= */}

                  <div
                    className={`${footerAlignmentClass} border-t pt-4`}
                    style={{
                      fontFamily:
                        template.footerFontFamily,
                      fontSize:
                        `${template.footerFontSize}px`,
                      color:
                        template.footerTextColor,
                      backgroundColor:
                        template.footerBackgroundColor,
                    }}
                  >
                    {template.footer}
                  </div>

                  {template.showPageNumbers && (
                    <div
                      className="mt-3 text-center text-xs"
                      style={{
                        color:
                          template.footerTextColor,
                      }}
                    >
                      Page 1
                    </div>
                  )}

                </div>

              </div>
            </section>

          </div>

        </div>
      </div>
    </DashboardLayout>
  );
}
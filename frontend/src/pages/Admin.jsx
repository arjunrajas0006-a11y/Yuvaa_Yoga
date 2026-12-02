import { useEffect, useState } from "react";
import api from "../api";
import AdminDashboard from "./AdminDashboard";

const resources = [
  { key: "courses", label: "Courses", endpoint: "/admin/courses" },
  { key: "categories", label: "Course Categories", endpoint: "/admin/categories", editable: false, deletable: false },
  { key: "members", label: "Members", endpoint: "/admin/members", createable: false, editable: false, deletable: false },
  { key: "enquiries", label: "Enquiries", endpoint: "/admin/enquiries", createable: false, deletable: false },
  { key: "tests", label: "Online Tests", endpoint: "/admin/tests", editable: false, deletable: false },
  { key: "questions", label: "Test Questions", editable: false, deletable: false },
  { key: "teachers", label: "Teachers", endpoint: "/admin/content/teachers" },
  { key: "events", label: "Events", endpoint: "/admin/content/events" },
  { key: "sliders", label: "Sliders", endpoint: "/admin/content/sliders" },
  { key: "gallery-categories", label: "Gallery Categories", endpoint: "/admin/content/gallery-categories" },
  { key: "gallery-items", label: "Gallery Items", endpoint: "/admin/content/gallery-items" },
  { key: "video-categories", label: "Video Categories", endpoint: "/admin/content/video-categories" },
  { key: "videos", label: "Videos", endpoint: "/admin/content/videos" },
  { key: "downloads", label: "Downloads", endpoint: "/admin/content/downloads" },
  { key: "testimonials", label: "Testimonials", endpoint: "/admin/content/testimonials" },
  { key: "articles", label: "Press Articles", endpoint: "/admin/content/articles" },
  { key: "partners", label: "Partners", endpoint: "/admin/content/partners" },
];

const resourceGroups = [
  { key: "learning", label: "Courses & learning", resources: ["courses", "categories"] },
  { key: "community", label: "People & enquiries", resources: ["members", "enquiries", "teachers"] },
  { key: "assessments", label: "Assessments", resources: ["tests", "questions"] },
  {
    key: "website",
    label: "Website content",
    resources: ["events", "sliders", "gallery-categories", "gallery-items", "video-categories", "videos", "downloads", "testimonials", "articles", "partners"],
  },
];
const fieldsByResource = {
  courses: [
    ["name", "Name"], ["slug", "Slug"], ["code", "Code"], ["category_id", "Category"],
    ["short_description", "Short description"], ["description", "Description"], ["image_path", "Image path"],
    ["actual_price", "Actual price"], ["final_price", "Final price"], ["lessons", "Lessons"],
    ["language", "Language"], ["skill_level", "Skill level"], ["certificate", "Certificate"],
    ["syllabus", "Syllabus"], ["video_url", "Video URL"], ["inclusions", "Inclusions"],
    ["status", "Status"], ["sort_order", "Sort order"],
  ],
  categories: [["name", "Name"], ["slug", "Slug"], ["description", "Description"], ["status", "Status"]],
  members: [["full_name", "Full name"], ["email", "Email"], ["phone", "Phone"], ["status", "Status"]],
  enquiries: [["status", "Status"], ["admin_notes", "Admin notes"]],
  tests: [["name", "Name"], ["description", "Description"], ["total_questions", "Total questions"], ["total_marks", "Total marks"], ["pass_marks", "Pass marks"], ["duration_minutes", "Duration (minutes)"], ["status", "Status"]],
  questions: [["question_text", "Question"], ["option_a", "Option A"], ["option_b", "Option B"], ["option_c", "Option C"], ["option_d", "Option D"], ["correct_option", "Correct option (A-D)"], ["positive_mark", "Positive marks"], ["negative_mark", "Negative marks"], ["status", "Status"], ["sort_order", "Sort order"]],
  teachers: [
    ["name", "Name"], ["slug", "Slug"], ["designation", "Designation"], ["short_description", "Short description"],
    ["about", "About"], ["experience", "Experience"], ["expertise", "Expertise"], ["education", "Education"],
    ["mobile", "Mobile"], ["email", "Email"], ["social_links", "Social links (JSON)"],
    ["image_path", "Image path"], ["status", "Status"], ["sort_order", "Sort order"],
  ],
  events: [
    ["name", "Name"], ["slug", "Slug"], ["description", "Description"], ["event_date", "Event date"],
    ["status", "Status"], ["sort_order", "Sort order"],
  ],
  sliders: [
    ["title", "Title"], ["text1", "Text 1"], ["text2", "Text 2"], ["image_path", "Image path"],
    ["page_link", "Link"], ["status", "Status"], ["sort_order", "Sort order"],
  ],
  "gallery-categories": [["name", "Name"], ["slug", "Slug"], ["status", "Status"], ["sort_order", "Sort order"]],
  "gallery-items": [["category_id", "Category"], ["title", "Title"], ["image_path", "Image path"], ["status", "Status"], ["sort_order", "Sort order"]],
  "video-categories": [["name", "Name"], ["slug", "Slug"], ["status", "Status"], ["sort_order", "Sort order"]],
  videos: [["category_id", "Category"], ["title", "Title"], ["youtube_url", "YouTube URL"], ["thumbnail", "Thumbnail path"], ["status", "Status"], ["sort_order", "Sort order"]],
  downloads: [["name", "Name"], ["description", "Description"], ["file_key", "File path"], ["status", "Status"], ["sort_order", "Sort order"]],
  testimonials: [["name", "Name"], ["role", "Role"], ["content", "Content"], ["image_path", "Image path"], ["status", "Status"], ["sort_order", "Sort order"]],
  articles: [["title", "Title"], ["slug", "Slug"], ["body", "Body"], ["image", "Image path"], ["published_at", "Published date"], ["status", "Status"], ["sort_order", "Sort order"]],
  partners: [["name", "Name"], ["logo_path", "Logo path"], ["website_url", "Website"], ["status", "Status"], ["sort_order", "Sort order"]],
};

const numericFields = new Set([
  "category_id", "sort_order", "actual_price", "final_price", "lessons",
  "total_questions", "total_marks", "pass_marks", "duration_minutes",
  "positive_mark", "negative_mark",
]);
const dateFields = new Set(["event_date", "published_at"]);
const requiredFieldsByResource = {
  courses: ["name"],
  categories: ["name"],
  members: [],
  enquiries: [],
  tests: ["name"],
  questions: ["question_text", "option_a", "option_b", "correct_option"],
  teachers: ["name"],
  events: ["name"],
  sliders: ["image_path"],
  "gallery-categories": ["name"],
  "gallery-items": ["image_path"],
  "video-categories": ["name"],
  videos: ["title", "youtube_url"],
  downloads: ["name", "file_key"],
  testimonials: ["name", "content"],
  articles: ["title"],
  partners: ["name", "logo_path"],
};
const textareaFields = new Set([
  "description", "short_description", "about", "body", "content", "syllabus", "inclusions", "social_links",
]);
const statusOptions = {
  courses: ["draft", "published", "disabled"],
  categories: ["active", "inactive"],
  members: ["active", "disabled"],
  enquiries: ["new", "contacted", "resolved", "closed"],
  tests: ["draft", "published", "disabled"],
  questions: ["active", "inactive"],
  teachers: ["active", "inactive", "disabled"],
  events: ["draft", "published", "disabled"],
  sliders: ["draft", "published", "disabled"],
  "gallery-categories": ["draft", "published", "disabled"],
  "gallery-items": ["draft", "published", "disabled"],
  "video-categories": ["draft", "published", "disabled"],
  videos: ["draft", "published", "disabled"],
  downloads: ["draft", "published", "disabled"],
  testimonials: ["draft", "published", "disabled"],
  articles: ["draft", "published", "disabled"],
  partners: ["draft", "published", "disabled"],
};
const categoryLookupByResource = {
  courses: "courseCategories",
  "gallery-items": "galleryCategories",
  videos: "videoCategories",
};
const descriptionsByResource = {
  courses: "Manage programme details, pricing, images, and learner information.",
  categories: "Categories organize courses and appear on published course cards.",
  events: "Published events are shown on the public events page.",
  "gallery-items": "Add images to a gallery category. Use a site path such as /img/gallery/1.jpg.",
  videos: "Add a video category first, then provide a valid YouTube URL and thumbnail.",
  downloads: "Use a public URL or a file path served by the site.",
  articles: "Published press articles appear on the public blog page.",
};
const workflowGuidanceByResource = {
  courses: "Create a course category first, complete the programme details, set it to published, then check it on the public Courses page.",
  categories: "Create course categories before assigning them to courses. Categories should be active to appear on published course cards.",
  members: "Review member records here. New member accounts are created through Register; administrator accounts are provisioned separately.",
  enquiries: "Open an enquiry to review the contact details and message, follow up with the visitor, then record the outcome and update its status.",
  tests: "Create the test first, add its questions from the list, then publish the test when it is ready for members.",
  questions: "Choose an online test, add its questions and answer options, and keep each question active when it should be included.",
  "gallery-categories": "Create and publish a gallery category before adding images to it.",
  "gallery-items": "Choose a gallery category, add a valid site image path, publish the item, and verify it on Gallery.",
  "video-categories": "Create and publish a video category before adding videos.",
  videos: "Choose a video category, add a valid YouTube URL, publish the video, and verify it on Resources.",
  teachers: "Set a teacher to active when their profile should appear on the public Teachers page.",
  events: "Publish an event when it is ready to appear on the public Events page.",
};

function toLocalDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function Admin() {
  const [active, setActive] = useState({ key: "dashboard", label: "Dashboard" });
  const [selectedTest, setSelectedTest] = useState(null);
  const [rows, setRows] = useState([]);
  const [editing, setEditing] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [lookups, setLookups] = useState({ courseCategories: [], galleryCategories: [], videoCategories: [] });
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fields = fieldsByResource[active.key] || [];

  async function load() {
    setError("");
    setLoading(true);
    try {
      const endpoint = active.key === "questions" ? `/admin/tests/${selectedTest.id}/questions` : active.endpoint;
      const r = await api.get(endpoint);
      setRows(r.data.data || []);
    } catch (e) {
      setError(e.response?.data?.message || "Could not load this section.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setEditing(null);
    setFormValues({});
    setRows([]);
    setSearch("");
    setMessage("");
    setError("");
    if (active.key !== "dashboard" && (active.key !== "questions" || selectedTest)) load();
  }, [active.key, selectedTest]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get("/admin/categories"),
      api.get("/admin/content/gallery-categories"),
      api.get("/admin/content/video-categories"),
    ]).then(([courseCategories, galleryCategories, videoCategories]) => {
      if (cancelled) return;
      setLookups({
        courseCategories: courseCategories.data.data || [],
        galleryCategories: galleryCategories.data.data || [],
        videoCategories: videoCategories.data.data || [],
      });
    }).catch(e => {
      if (!cancelled) setError(e.response?.data?.message || "Could not load admin overview data.");
    });
    return () => { cancelled = true; };
  }, []);

  function editRow(row) {
    setError("");
    setMessage("");
    setEditing(row);
    setFormValues(Object.fromEntries(fields.map(([key]) => {
      const value = row[key];
      if (dateFields.has(key)) return [key, toLocalDateTime(value)];
      if (key === "certificate") return [key, value ? "true" : "false"];
      return [key, value === null || value === undefined ? "" : String(value)];
    })));
  }

  function changeField(key, value) {
    setFormValues(current => ({ ...current, [key]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    const payload = {};
    try {
      for (const [key] of fields) {
        const value = formValues[key] ?? (key === "status" ? statusOptions[active.key]?.[0] || "draft" : "");
        if (numericFields.has(key)) {
          if (value !== "") {
            const number = Number(value);
            if (!Number.isFinite(number)) throw new Error(`${key.replaceAll("_", " ")} must be a valid number.`);
            payload[key] = number;
          }
        } else if (key === "certificate") {
          payload[key] = value === "true";
        } else if (dateFields.has(key)) {
          payload[key] = value ? new Date(value).toISOString() : null;
        } else {
          if (!editing && value === "" && key !== "status" && key !== "certificate") continue;
          payload[key] = value;
        }
      }
      const endpoint = active.key === "questions" ? `/admin/tests/${selectedTest.id}/questions` : active.endpoint;
      if (editing) await api.patch(`${endpoint}/${editing.id}`, payload);
      else await api.post(endpoint, payload);
      setMessage(editing ? "Changes saved." : "Record created.");
      setEditing(null);
      setFormValues({});
      await load();
    } catch (e) {
      setError(e.response?.data?.message || e.message || "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(row) {
    if (active.deletable === false) return;
    if (!window.confirm(`Disable "${row.name || row.title}"?`)) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await api.delete(`${active.endpoint}/${row.id}`);
      setMessage("Record disabled.");
      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Could not disable record.");
    } finally {
      setSaving(false);
    }
  }

  const visibleRows = rows.filter(row => Object.values(row).some(value =>
    String(value ?? "").toLowerCase().includes(search.toLowerCase())));
  const categoryOptions = lookups[categoryLookupByResource[active.key]] || [];
  const activeGroup = resourceGroups.find(group => group.resources.includes(active.key));
  return (
    <main className="page admin-page">
      <section className="section page-header">
        <div className="container">
          <p className="eyebrow">ADMINISTRATION</p>
          <h1>{active.key === "dashboard" ? "Admin Dashboard" : "Content Management"}</h1>
          <p>{active.key === "dashboard" ? "Review current website activity and manage the content displayed across Yuvaa Yoga." : "Manage the content displayed across the Yuvaa Yoga website."}</p>
        </div>
      </section>
      <section className="section admin-section">
        <div className="container">
          <div className="admin-overview-navigation">
            <button
              type="button"
              className={active.key === "dashboard" ? "active" : ""}
              aria-pressed={active.key === "dashboard"}
              onClick={() => setActive({ key: "dashboard", label: "Dashboard" })}
            >Dashboard overview</button>
          </div>
          <div className="admin-resource-navigation" aria-label="Content management sections">
            {resourceGroups.map(group => (
              <section className="admin-resource-group" key={group.key} aria-labelledby={`admin-group-${group.key}`}>
                <h2 id={`admin-group-${group.key}`}>{group.label}</h2>
                <div className="admin-tabs" role="group" aria-label={group.label}>
                  {group.resources.map(key => {
                    const resource = resources.find(item => item.key === key);
                    return resource && <button
                      key={resource.key}
                      type="button"
                      className={resource.key === active.key ? "active" : ""}
                      aria-pressed={resource.key === active.key}
                      onClick={() => setActive(resource)}
                    >{resource.label}</button>;
                  })}
                </div>
              </section>
            ))}
          </div>
          {active.key === "dashboard" ? (
            <AdminDashboard onNavigate={key => setActive(resources.find(resource => resource.key === key) || resources[0])} />
          ) : (
            <>
          {message && <p className="success" role="status">{message}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="admin-workspace-guide">
            <div>
              <p className="eyebrow">{activeGroup?.label || "ADMIN WORKSPACE"} / {active.label}</p>
              <p>{workflowGuidanceByResource[active.key] || "Create or update the record, publish it when it is ready, then verify the corresponding public page."}</p>
            </div>
            <button type="button" className="outline" onClick={() => setActive({ key: "dashboard", label: "Dashboard" })}>
              Back to dashboard
            </button>
          </div>
          <div className="admin-layout" id="admin-workspace">
            <div className="admin-editor">
              <div className="admin-panel-heading">
                <div>
                  <p className="eyebrow">{editing ? "EDIT RECORD" : "CREATE RECORD"}</p>
                  <h2>{editing ? `Edit ${active.label}` : `Add ${active.label}`}</h2>
                </div>
                {editing && <button type="button" className="outline" onClick={() => { setEditing(null); setFormValues({}); }}>Cancel edit</button>}
              </div>
              {descriptionsByResource[active.key] && <p className="admin-help">{descriptionsByResource[active.key]}</p>}
              {active.key === "enquiries" && editing && <EnquiryRecord enquiry={editing} />}
              {active.key === "questions" && <p className="admin-help">For test: {selectedTest?.name || "Select a test from the list first."}</p>}
              {active.key === "questions" && !selectedTest ? (
                <p className="muted">Choose Questions from an online test record to manage its questions.</p>
              ) : active.createable === false && !editing ? (
                <p className="muted">Select a record from the list to update it.</p>
              ) : (
                <form className="admin-form" onSubmit={submit}>
                  {fields.map(([key, label]) => <AdminField
                    key={`${active.key}-${key}`}
                    resource={active.key}
                    field={key}
                    label={label}
                    value={formValues[key] ?? (key === "status" ? statusOptions[active.key]?.[0] || "draft" : key === "certificate" ? "false" : "")}
                    options={categoryOptions}
                    onChange={value => changeField(key, value)}
                  />)}
                  <div className="admin-form-actions">
                    {active.createable !== false && <button className="button" type="submit" disabled={saving || loading}>
                      {saving ? "Saving..." : editing ? "Save changes" : "Create record"}
                    </button>}
                    {active.createable === false && editing && <button className="button" type="submit" disabled={saving || loading}>
                      {saving ? "Saving..." : "Save changes"}
                    </button>}
                  </div>
                </form>
              )}
            </div>
            <div className="admin-list">
              <div className="admin-list-heading">
                <div><p className="eyebrow">CONTENT LIBRARY</p><h2>{active.label}</h2></div>
                <span className="admin-count">{visibleRows.length} {visibleRows.length === 1 ? "record" : "records"}</span>
              </div>
              <label className="admin-search">Search records
                <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${active.label.toLowerCase()}...`} />
              </label>
              {loading ? <p className="muted" role="status">Loading {active.label.toLowerCase()}...</p> : visibleRows.map(row => (
                <article className="admin-row" key={row.id}>
                  <div className="admin-row-info">
                    <strong>{row.name || row.title || row.full_name || row.email || `Record #${row.id}`}</strong>
                    <span>#{row.id}{row.status ? ` | ${row.status}` : ""}</span>
                    {active.key === "enquiries" && <div className="admin-enquiry-summary">
                      <span>{row.type === "contact" ? "Contact enquiry" : "Course enquiry"}{row.course ? ` · ${row.course}` : ""}</span>
                      <a href={`mailto:${row.email}`}>{row.email}</a>
                      {row.message && <p>{row.message}</p>}
                    </div>}
                  </div>
                  <div className="admin-row-actions">
                    {active.key === "tests" && <button type="button" className="outline" onClick={() => { setSelectedTest(row); setActive(resources.find(resource => resource.key === "questions")); }}>Questions</button>}
                    {active.editable !== false && <button type="button" className="outline" onClick={() => editRow(row)}>{active.key === "enquiries" ? "Follow up" : "Edit"}</button>}
                    {active.deletable !== false && <button type="button" className="danger" disabled={saving} onClick={() => remove(row)}>Disable</button>}
                  </div>
                </article>
              ))}
              {!loading && !visibleRows.length && <p className="admin-empty">{active.key === "enquiries" ? "No matching enquiries. New contact and course submissions will appear here." : "No matching records. Create one using the form."}</p>}
            </div>
          </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

function EnquiryRecord({ enquiry }) {
  return (
    <section className="admin-enquiry-record" aria-labelledby="admin-enquiry-record-title">
      <p className="eyebrow">VISITOR MESSAGE</p>
      <h3 id="admin-enquiry-record-title">{enquiry.name}</h3>
      <div className="admin-enquiry-contact">
        <a href={`mailto:${enquiry.email}`}>{enquiry.email}</a>
        {enquiry.phone && <a href={`tel:${enquiry.phone}`}>{enquiry.phone}</a>}
        {enquiry.course && <span>Course: {enquiry.course}</span>}
      </div>
      <p className="admin-enquiry-message">{enquiry.message || "No message was included."}</p>
    </section>
  );
}

function AdminField({ resource, field, label, value, options, onChange }) {
  const id = `admin-${resource}-${field}`;
  const required = requiredFieldsByResource[resource]?.includes(field) || false;
  const categoryLookup = categoryLookupByResource[resource];
  const statuses = statusOptions[resource] || ["draft", "published", "disabled"];
  let control;

  if (field === "status") {
    control = <select id={id} name={field} value={value} onChange={e => onChange(e.target.value)}>
      {statuses.map(status => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
    </select>;
  } else if (field === "certificate") {
    control = <select id={id} name={field} value={value} onChange={e => onChange(e.target.value)}>
      <option value="false">No</option>
      <option value="true">Yes</option>
    </select>;
  } else if (categoryLookup && field === "category_id") {
    control = <select id={id} name={field} value={value} required={required} onChange={e => onChange(e.target.value)}>
      <option value="">Select a category</option>
      {options.map(option => <option key={option.id} value={option.id}>{option.name} (#{option.id})</option>)}
    </select>;
  } else if (textareaFields.has(field)) {
    control = <textarea id={id} name={field} value={value} required={required} onChange={e => onChange(e.target.value)} />;
  } else {
    const type = dateFields.has(field) ? "datetime-local"
      : numericFields.has(field) ? "number"
        : field === "email" ? "email"
          : ["youtube_url", "video_url", "website_url", "page_link"].includes(field) ? "url"
            : "text";
    control = <input
      id={id}
      name={field}
      type={type}
      min={numericFields.has(field) && field !== "negative_mark" ? "0" : undefined}
      step={["actual_price", "final_price", "total_marks", "pass_marks", "positive_mark", "negative_mark"].includes(field) ? "0.01" : numericFields.has(field) ? "1" : undefined}
      value={value}
      required={required}
      onChange={e => onChange(e.target.value)}
    />;
  }

  return <label className="admin-field" htmlFor={id}>
    <span>{label}{required && <span className="required-mark"> *</span>}</span>
    {control}
    {field === "image_path" && <small>Use a site-relative path, for example /img/gallery/1.jpg.</small>}
    {field === "category_id" && !options.length && categoryLookup && <small>Create a category first, then select it here.</small>}
  </label>;
}

import { useEffect, useRef, useState } from "react";
import {
  BookOpen, CalendarDays, ChevronLeft, ChevronRight, ClipboardList, FileImage,
  FileText, GraduationCap, LayoutDashboard, LogOut, MessageSquareText, Pencil,
  Plus, RefreshCw, Settings, Trash2, UserRound, UsersRound, Video, X,
} from "lucide-react";
import api from "../api";
import AdminDashboard from "./AdminDashboard";
import { Link } from "react-router-dom";

const resources = [
  { key: "members", label: "User Accounts", endpoint: "/admin/members", createable: false },
  { key: "categories", label: "Programme Categories", endpoint: "/admin/categories" },
  { key: "courses", label: "Programmes", endpoint: "/admin/courses" },
  { key: "enquiries", label: "Contact Enquiries", endpoint: "/admin/enquiries", createable: false },
  { key: "tests", label: "Online Tests", endpoint: "/admin/tests" },
  { key: "questions", label: "Test Questions" },
  { key: "course-meetings", label: "Live Classes", endpoint: "/admin/content/course-meetings" },
  { key: "articles", label: "Blogs", endpoint: "/admin/content/articles" },
  { key: "gallery-categories", label: "Gallery Categories", endpoint: "/admin/content/gallery-categories" },
  { key: "gallery-items", label: "Gallery", endpoint: "/admin/content/gallery-items" },
  { key: "videos", label: "Videos", endpoint: "/admin/content/videos" },
  { key: "video-categories", label: "Video Categories", endpoint: "/admin/content/video-categories" },
  { key: "downloads", label: "Downloads", endpoint: "/admin/content/downloads" },
  { key: "sliders", label: "Sliders", endpoint: "/admin/content/sliders" },
  { key: "about-categories", label: "About Categories", endpoint: "/admin/content/about-categories" },
  { key: "about-content", label: "About", endpoint: "/admin/content/about-content" },
  { key: "partners", label: "Partners", endpoint: "/admin/content/partners" },
  { key: "clients", label: "Clients", endpoint: "/admin/content/clients" },
  { key: "testimonials", label: "Testimonials", endpoint: "/admin/content/testimonials" },
  { key: "teachers", label: "Yogis & Instructors", endpoint: "/admin/content/teachers" },
  { key: "events", label: "Events", endpoint: "/admin/content/events" },
];

const resourceGroups = [
  { key: "modules", label: "Your Modules", resources: ["members", "teachers", "courses", "course-meetings", "enquiries"] },
  { key: "learning", label: "Learning & Events", resources: ["categories", "tests", "questions", "events"] },
  { key: "media", label: "Media & Publishing", resources: ["articles", "gallery-categories", "gallery-items", "video-categories", "videos", "downloads"] },
  { key: "website", label: "Website Content", resources: ["sliders", "about-categories", "about-content", "partners", "clients", "testimonials"] },
];
const sidebarIcons = {
  members: UsersRound,
  teachers: GraduationCap,
  courses: BookOpen,
  "course-meetings": Video,
  enquiries: MessageSquareText,
  categories: BookOpen,
  tests: ClipboardList,
  questions: ClipboardList,
  events: CalendarDays,
  articles: FileText,
  "gallery-categories": FileImage,
  "gallery-items": FileImage,
  "video-categories": Video,
  videos: Video,
  downloads: FileText,
  sliders: FileImage,
  "about-categories": FileText,
  "about-content": FileText,
};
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
  members: [["full_name", "Full name"], ["phone", "Phone"], ["status", "Status"]],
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
  "course-meetings": [["course_id", "Course"], ["title", "Title"], ["meeting_url", "Meeting URL"], ["start_at", "Starts at"], ["end_at", "Ends at"], ["access_notes", "Access notes"], ["status", "Status"]],
  "about-categories": [["name", "Name"], ["slug", "Slug"], ["description", "Description"], ["status", "Status"], ["sort_order", "Sort order"]],
  "about-content": [["category_id", "About category"], ["title", "Title"], ["body", "Body"], ["image_path", "Image path"], ["status", "Status"], ["sort_order", "Sort order"]],
  clients: [["name", "Name"], ["logo_path", "Logo path"], ["website_url", "Website"], ["status", "Status"], ["sort_order", "Sort order"]],
};

const numericFields = new Set([
  "category_id", "course_id", "sort_order", "actual_price", "final_price", "lessons",
  "total_questions", "total_marks", "pass_marks", "duration_minutes",
  "positive_mark", "negative_mark",
]);
const dateFields = new Set(["event_date", "published_at", "start_at", "end_at"]);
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
  "course-meetings": ["course_id", "title", "meeting_url"],
  "about-categories": ["name"],
  "about-content": ["category_id", "title"],
  clients: ["name", "logo_path"],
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
  "course-meetings": ["active", "inactive", "disabled"],
  "about-categories": ["draft", "published", "disabled"],
  "about-content": ["draft", "published", "disabled"],
  clients: ["draft", "published", "disabled"],
};
const categoryLookupByResource = {
  courses: "courseCategories",
  "gallery-items": "galleryCategories",
  videos: "videoCategories",
  "course-meetings": "courses",
  "about-content": "aboutCategories",
};
const lookupFieldByResource = {
  courses: "category_id",
  "gallery-items": "category_id",
  videos: "category_id",
  "course-meetings": "course_id",
  "about-content": "category_id",
};
const tableColumnsByResource = {
  members: [["id", "ID"], ["full_name", "Name"], ["email", "Email"], ["phone", "Phone"], ["status", "Status"], ["created_at", "Joined"]],
  categories: [["id", "ID"], ["name", "Name"], ["slug", "Slug"], ["status", "Status"]],
  courses: [["id", "ID"], ["name", "Course"], ["category_id", "Category"], ["final_price", "Price"], ["status", "Status"]],
  enquiries: [["id", "ID"], ["name", "Name"], ["email", "Email"], ["course", "Course"], ["status", "Status"]],
  tests: [["id", "ID"], ["name", "Test"], ["total_questions", "Questions"], ["duration_minutes", "Duration"], ["status", "Status"]],
  questions: [["id", "ID"], ["question_text", "Question"], ["correct_option", "Answer"], ["status", "Status"]],
  "course-meetings": [["id", "ID"], ["title", "Meeting"], ["course_id", "Course"], ["start_at", "Starts"], ["end_at", "Ends"], ["status", "Status"]],
  teachers: [["id", "ID"], ["name", "Name"], ["designation", "Role"], ["email", "Email"], ["status", "Status"]],
  events: [["id", "ID"], ["name", "Event"], ["event_date", "Date"], ["status", "Status"]],
  sliders: [["id", "ID"], ["title", "Title"], ["page_link", "Link"], ["status", "Status"]],
  "gallery-categories": [["id", "ID"], ["name", "Category"], ["slug", "Slug"], ["status", "Status"]],
  "gallery-items": [["id", "ID"], ["title", "Title"], ["category_id", "Category"], ["image_path", "Image"], ["status", "Status"]],
  "video-categories": [["id", "ID"], ["name", "Category"], ["slug", "Slug"], ["status", "Status"]],
  videos: [["id", "ID"], ["title", "Title"], ["category_id", "Category"], ["youtube_url", "Video"], ["status", "Status"]],
  downloads: [["id", "ID"], ["name", "Name"], ["file_key", "File"], ["status", "Status"]],
  testimonials: [["id", "ID"], ["name", "Name"], ["role", "Role"], ["content", "Testimonial"], ["status", "Status"]],
  articles: [["id", "ID"], ["title", "Title"], ["slug", "Slug"], ["status", "Status"], ["published_at", "Published"]],
  partners: [["id", "ID"], ["name", "Name"], ["website_url", "Website"], ["status", "Status"]],
  clients: [["id", "ID"], ["name", "Name"], ["website_url", "Website"], ["status", "Status"]],
  "about-categories": [["id", "ID"], ["name", "Category"], ["slug", "Slug"], ["status", "Status"]],
  "about-content": [["id", "ID"], ["title", "Title"], ["category_id", "Category"], ["status", "Status"]],
};
const descriptionsByResource = {
  courses: "Manage programme details, pricing, images, and learner information.",
  categories: "Categories organize courses and appear on published course cards.",
  events: "Published events are shown on the public events page.",
  "gallery-items": "Add images to a gallery category. Use a site path such as /img/gallery/1.jpg.",
  videos: "Add a video category first, then provide a valid YouTube URL and thumbnail.",
  downloads: "Use a public URL or a file path served by the site.",
  articles: "Published press articles appear on the public blog page.",
  "course-meetings": "Active meetings are shown only to members with an active enrolment in the selected course.",
  "about-categories": "Create an About category before adding the published content that belongs to it.",
  "about-content": "Published content appears on the public About page.",
  clients: "Published clients appear in the homepage clients section.",
};
const moduleDescriptionsByResource = {
  members: "Review registered learners, update their account details, or deactivate access.",
  categories: "Organize related programmes before publishing courses.",
  courses: "Create and maintain the programmes members can browse and request to join.",
  enquiries: "Review contact and course requests, record follow-up, and remove resolved records when appropriate.",
  tests: "Create and publish assessments for signed-in members.",
  questions: "Manage the questions and answer options for the selected online test.",
  "course-meetings": "Schedule course meetings. Only members with active enrolment can access active meeting links.",
  articles: "Students browse published wellness articles. Use this list to review and publish article drafts.",
  teachers: "Maintain the teacher profiles displayed on the public website.",
  events: "Publish workshops and events for visitors to explore.",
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
  "course-meetings": "Choose a course, add the meeting URL and schedule, then set the meeting to active. Members need an active enrolment to access it.",
  "about-categories": "Create the category first, then add About content and publish both the category and its content.",
  "about-content": "Choose an About category and publish the content to show it on the public About page.",
  clients: "Add a client name and logo path, publish it, then verify it on the homepage.",
  teachers: "Set a teacher to active when their profile should appear on the public Teachers page.",
  events: "Publish an event when it is ready to appear on the public Events page.",
};

function toLocalDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function recordLabel(row) {
  return row.name || row.title || row.full_name || row.question_text || row.email || `Record #${row.id}`;
}

function formatCell(field, value) {
  if (value === null || value === undefined || value === "") return "—";
  if (["event_date", "published_at", "start_at", "end_at", "created_at"].includes(field)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
  }
  if (field === "final_price" || field === "actual_price") return `INR ${Number(value).toLocaleString()}`;
  if (["image_path", "logo_path", "thumbnail", "file_key", "youtube_url", "meeting_url", "page_link", "website_url"].includes(field)) {
    return String(value).length > 46 ? `${String(value).slice(0, 43)}...` : value;
  }
  if (["description", "body", "content", "access_notes", "message"].includes(field)) {
    return String(value).length > 70 ? `${String(value).slice(0, 67)}...` : value;
  }
  return String(value);
}

export default function Admin({ user, onLogout }) {
  const [active, setActive] = useState({ key: "dashboard", label: "Dashboard" });
  const [selectedTest, setSelectedTest] = useState(null);
  const [availableTests, setAvailableTests] = useState([]);
  const [rows, setRows] = useState([]);
  const [editing, setEditing] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [lookups, setLookups] = useState({
    courseCategories: [], galleryCategories: [], videoCategories: [], courses: [], aboutCategories: [],
  });
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [page, setPage] = useState(1);
  const [memberPagination, setMemberPagination] = useState({ pages: 1, total: 0 });
  const fields = fieldsByResource[active.key] || [];
  const loadSequence = useRef(0);

  function endpointFor(resource = active) {
    if (resource.key === "questions") {
      return selectedTest ? `/admin/tests/${selectedTest.id}/questions` : null;
    }
    return resource.endpoint;
  }

  function navigateTo(resource) {
    setActive(resource);
    setPage(1);
    setSearch("");
    setShowEditor(false);
    setEditing(null);
    setFormValues({});
    if (resource.key === "questions") setSelectedTest(null);
  }

  async function load() {
    const sequence = ++loadSequence.current;
    setError("");
    setLoading(true);
    try {
      const endpoint = endpointFor();
      if (!endpoint) return;
      const params = active.key === "members" ? { page, per_page: 10, search } : undefined;
      const r = await api.get(endpoint, { params });
      if (sequence !== loadSequence.current) return;
      setRows(r.data.data || []);
      if (active.key === "members") {
        setMemberPagination({
          pages: r.data.pagination?.pages || 1,
          total: r.data.pagination?.total || 0,
        });
      }
    } catch (e) {
      if (sequence === loadSequence.current) {
        setError(e.response?.data?.message || "Could not load this section.");
      }
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }

  useEffect(() => {
    setEditing(null);
    setFormValues({});
    setRows([]);
    setShowEditor(false);
    setMessage("");
    setError("");
  }, [active.key, selectedTest]);

  useEffect(() => {
    if (active.key === "dashboard") return undefined;
    if (active.key === "questions" && !selectedTest) {
      const sequence = ++loadSequence.current;
      let cancelled = false;
      setLoading(true);
      api.get("/admin/tests")
        .then(response => {
          if (!cancelled && sequence === loadSequence.current) setAvailableTests(response.data.data || []);
        })
        .catch(e => {
          if (!cancelled && sequence === loadSequence.current) setError(e.response?.data?.message || "Could not load online tests.");
        })
        .finally(() => {
          if (!cancelled && sequence === loadSequence.current) setLoading(false);
        });
      return () => { cancelled = true; };
    }
    load();
    return () => { loadSequence.current += 1; };
  }, [active.key, selectedTest?.id, page, active.key === "members" ? search : ""]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get("/admin/categories"),
      api.get("/admin/content/gallery-categories"),
      api.get("/admin/content/video-categories"),
      api.get("/admin/courses"),
      api.get("/admin/content/about-categories"),
    ]).then(([courseCategories, galleryCategories, videoCategories, courses, aboutCategories]) => {
      if (cancelled) return;
      setLookups({
        courseCategories: courseCategories.data.data || [],
        galleryCategories: galleryCategories.data.data || [],
        videoCategories: videoCategories.data.data || [],
        courses: courses.data.data || [],
        aboutCategories: aboutCategories.data.data || [],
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
    setShowEditor(true);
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
      const endpoint = endpointFor();
      if (!endpoint) throw new Error("Choose an online test before managing its questions.");
      if (editing) await api.patch(`${endpoint}/${editing.id}`, payload);
      else await api.post(endpoint, payload);
      setMessage(editing ? "Changes saved." : "Record created.");
      setEditing(null);
      setFormValues({});
      setShowEditor(false);
      await load();
    } catch (e) {
      setError(e.response?.data?.message || e.message || "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(row) {
    if (active.deletable === false) return;
    const endpoint = endpointFor();
    if (!endpoint) {
      setError("Choose an online test before managing its questions.");
      return;
    }
    const action = active.key === "members" ? "deactivate"
      : active.key === "categories" ? "deactivate"
        : active.key === "enquiries" ? "delete"
          : "delete";
    if (!window.confirm(`${action === "deactivate" ? "Deactivate" : "Delete"} "${recordLabel(row)}"?`)) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      if (active.key === "members") {
        await api.patch(`${endpoint}/${row.id}`, { status: "disabled" });
      } else if (active.key === "categories") {
        await api.patch(`${endpoint}/${row.id}`, { status: "inactive" });
      } else {
        await api.delete(`${endpoint}/${row.id}`);
      }
      setMessage(action === "deactivate" ? "Record deactivated." : "Record deleted or disabled.");
      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Could not disable record.");
    } finally {
      setSaving(false);
    }
  }

  const filteredRows = active.key === "members" ? rows : rows.filter(row => Object.values(row).some(value =>
    String(value ?? "").toLowerCase().includes(search.toLowerCase())));
  const totalRows = active.key === "members" ? memberPagination.total : filteredRows.length;
  const totalPages = active.key === "members" ? Math.max(1, memberPagination.pages) : Math.max(1, Math.ceil(totalRows / 10));
  const pageRows = active.key === "members" ? rows : filteredRows.slice((page - 1) * 10, page * 10);
  const startRecord = totalRows ? (page - 1) * 10 + 1 : 0;
  const endRecord = active.key === "members" ? Math.min(page * 10, totalRows) : Math.min(page * 10, totalRows);
  const activeGroup = resourceGroups.find(group => group.resources.includes(active.key));
  const displayName = user?.full_name?.trim() || "Administrator";
  const avatarInitials = displayName.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  return (
    <main className="page admin-page admin-console">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <Link to="/" aria-label="Yuvaa Yoga home"><img src="/img/logo.png" alt="Yuvaa Yoga" /></Link>
        </div>
        <p className="admin-sidebar-title">Administration</p>
        <nav aria-label="Admin sections">
            <button
              type="button"
              className={`admin-sidebar-link ${active.key === "dashboard" ? "active" : ""}`}
              aria-pressed={active.key === "dashboard"}
              onClick={() => navigateTo({ key: "dashboard", label: "Dashboard" })}
            ><LayoutDashboard size={17} aria-hidden="true" /><span>Overview</span></button>
            {resourceGroups.map(group => (
              <section className="admin-sidebar-group" key={group.key} aria-labelledby={`admin-group-${group.key}`}>
                <h2 id={`admin-group-${group.key}`}>{group.label}</h2>
                <ul>
                  {group.resources.map(key => {
                    const resource = resources.find(item => item.key === key);
                    const Icon = sidebarIcons[key] || FileText;
                    return resource && <li key={resource.key}>
                      <button
                        type="button"
                        className={`admin-sidebar-link ${resource.key === active.key ? "active" : ""}`}
                        aria-pressed={resource.key === active.key}
                        onClick={() => navigateTo(resource)}
                      ><Icon size={16} aria-hidden="true" /><span>{resource.label}</span><ChevronRight size={15} aria-hidden="true" className="admin-sidebar-chevron" /></button>
                    </li>;
                  })}
                </ul>
              </section>
            ))}
        </nav>
        <div className="admin-sidebar-footer">
          <Link to="/profile"><Settings size={17} aria-hidden="true" /><span>Account settings</span></Link>
          <button type="button" onClick={onLogout}><LogOut size={17} aria-hidden="true" /><span>Sign out</span></button>
        </div>
      </aside>
      <div className="admin-console-main">
        <header className="admin-console-topbar">
          <div className="admin-console-greeting">
            <p>{new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "short" }).format(new Date())}</p>
            <strong>{displayName}</strong>
          </div>
          <div className="admin-console-actions">
            <Link to="/profile" className="admin-console-profile">
              <span className="admin-console-avatar" aria-hidden="true">{avatarInitials}</span>
              <span>{displayName}</span>
            </Link>
            <button type="button" className="admin-console-logout" onClick={onLogout} aria-label="Sign out" title="Sign out">
              <LogOut size={18} aria-hidden="true" />
            </button>
          </div>
        </header>
        <div className="admin-console-content">
          <div className="admin-workspace-content">
          {active.key === "dashboard" ? (
            <AdminDashboard onNavigate={key => navigateTo(resources.find(resource => resource.key === key) || resources[0])} />
          ) : (
            <>
          {message && <p className="success" role="status">{message}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="admin-workspace-guide">
            <div>
              <p className="eyebrow">{activeGroup?.label || "ADMIN WORKSPACE"} / {active.label}</p>
              <p>{workflowGuidanceByResource[active.key] || "Create or update the record, publish it when it is ready, then verify the corresponding public page."}</p>
            </div>
            <button type="button" className="outline" onClick={() => navigateTo({ key: "dashboard", label: "Dashboard" })}>
              Back to dashboard
            </button>
          </div>
          {active.key === "questions" && !selectedTest ? (
            <section className="admin-record-panel admin-question-test-picker">
              <p className="muted">Choose an online test to add, edit, or remove its questions.</p>
              {loading ? <p className="muted" role="status">Loading online tests...</p> : availableTests.length ? (
                <ul>{availableTests.map(test => <li key={test.id}>
                  <button type="button" className="outline" onClick={() => setSelectedTest(test)}>
                    {test.name} <span>{test.status}</span>
                  </button>
                </li>)}</ul>
              ) : <p className="admin-empty">Create an online test first, then return here to add questions.</p>}
            </section>
          ) : (
            <>
              <div className="admin-module-heading">
                <div>
                  <p className="eyebrow">WORKSPACE MODULE</p>
                  <h2>{active.key === "articles" ? "Blogs" : active.label}</h2>
                  <p>{moduleDescriptionsByResource[active.key] || descriptionsByResource[active.key] || workflowGuidanceByResource[active.key] || "Manage records displayed across the Yuvaa Yoga website."}</p>
                </div>
                {active.createable !== false && <button
                  className="button admin-add-button"
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setFormValues({});
                    setError("");
                    setMessage("");
                    setShowEditor(true);
                  }}
                ><Plus size={17} aria-hidden="true" /> Add new</button>}
              </div>
              {active.key === "questions" && selectedTest && <div className="admin-selected-test">
                <span>Questions for <strong>{selectedTest.name}</strong></span>
                <button type="button" className="admin-inline-button" onClick={() => {
                  setSelectedTest(null);
                  setShowEditor(false);
                  setEditing(null);
                }}>Choose another test</button>
              </div>}
              <section className="admin-record-panel" id="admin-workspace">
                <div className="admin-record-toolbar">
                  <label className="admin-search">
                    <span className="sr-only">Search {active.label.toLowerCase()}</span>
                    <input
                      type="search"
                      value={search}
                      onChange={event => {
                        setSearch(event.target.value);
                        setPage(1);
                      }}
                      placeholder={`Search ${active.label.toLowerCase()}...`}
                    />
                  </label>
                  <div className="admin-record-toolbar-actions">
                    <button className="outline admin-refresh-button" type="button" disabled={loading} onClick={load}>
                      <RefreshCw size={16} aria-hidden="true" /> Refresh
                    </button>
                  </div>
                </div>

                {showEditor && <section className="admin-editor-panel" aria-labelledby="admin-editor-title">
                  <div className="admin-panel-heading">
                    <div>
                      <p className="eyebrow">{editing ? "EDIT RECORD" : "NEW RECORD"}</p>
                      <h2 id="admin-editor-title">{editing ? `Edit ${active.label}` : `Add ${active.label}`}</h2>
                    </div>
                    <button type="button" className="admin-icon-button" aria-label="Close form" onClick={() => {
                      setShowEditor(false);
                      setEditing(null);
                      setFormValues({});
                    }}><X size={18} aria-hidden="true" /></button>
                  </div>
                  {descriptionsByResource[active.key] && <p className="admin-help">{descriptionsByResource[active.key]}</p>}
                  {active.key === "enquiries" && editing && <EnquiryRecord enquiry={editing} />}
                  <form className="admin-form" onSubmit={submit}>
                    {fields.map(([key, label]) => <AdminField
                      key={`${active.key}-${key}`}
                      resource={active.key}
                      field={key}
                      label={label}
                      value={formValues[key] ?? (key === "status" ? statusOptions[active.key]?.[0] || "draft" : key === "certificate" ? "false" : "")}
                      options={lookups[categoryLookupByResource[active.key]] || []}
                      onChange={value => changeField(key, value)}
                    />)}
                    <div className="admin-form-actions">
                      <button className="button" type="submit" disabled={saving || loading}>
                        {saving ? "Saving..." : editing ? "Save changes" : "Create record"}
                      </button>
                      <button className="outline" type="button" onClick={() => {
                        setShowEditor(false);
                        setEditing(null);
                        setFormValues({});
                      }}>Cancel</button>
                    </div>
                  </form>
                </section>}

                <div className="admin-table-scroll">
                  <table className="admin-record-table">
                    <thead>
                      <tr>
                        {(tableColumnsByResource[active.key] || [["id", "ID"], ["name", "Name"], ["status", "Status"]]).map(([field, label]) => (
                          <th scope="col" key={field}>{label}</th>
                        ))}
                        <th scope="col" className="admin-actions-heading">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td className="admin-table-state" colSpan={(tableColumnsByResource[active.key] || []).length + 1}>Loading {active.label.toLowerCase()}...</td></tr>
                      ) : pageRows.map(row => (
                        <tr key={row.id}>
                          {(tableColumnsByResource[active.key] || [["id", "ID"], ["name", "Name"], ["status", "Status"]]).map(([field]) => (
                            <td key={field} title={row[field] == null ? "" : String(row[field])}>
                              {field === "status" && row[field] ? (
                                <span className={`admin-status-pill status-${String(row[field]).toLowerCase()}`}>{formatCell(field, row[field])}</span>
                              ) : formatCell(field, row[field])}
                            </td>
                          ))}
                          <td className="admin-record-actions">
                            {active.key === "tests" && <button
                              type="button"
                              className="admin-icon-button admin-question-action"
                              aria-label={`Manage questions for ${recordLabel(row)}`}
                              title="Manage questions"
                              onClick={() => {
                                setSelectedTest(row);
                                setActive(resources.find(resource => resource.key === "questions"));
                                setPage(1);
                                setSearch("");
                              }}
                            ><span>Questions</span></button>}
                            <button
                              type="button"
                              className="admin-icon-button"
                              aria-label={`Edit ${recordLabel(row)}`}
                              title="Edit"
                              onClick={() => editRow(row)}
                            ><Pencil size={17} aria-hidden="true" /></button>
                            <button
                              type="button"
                              className={`admin-icon-button ${active.key === "members" || active.key === "categories" ? "admin-deactivate-button" : "admin-delete-button"}`}
                              aria-label={`${active.key === "members" || active.key === "categories" ? "Deactivate" : "Delete"} ${recordLabel(row)}`}
                              title={active.key === "members" || active.key === "categories" ? "Deactivate" : "Delete"}
                              disabled={saving}
                              onClick={() => remove(row)}
                            ><Trash2 size={17} aria-hidden="true" /></button>
                          </td>
                        </tr>
                      ))}
                      {!loading && !pageRows.length && <tr>
                        <td className="admin-table-state" colSpan={(tableColumnsByResource[active.key] || []).length + 1}>
                          {active.key === "enquiries" ? "No matching enquiries. New contact and course submissions will appear here." : "No matching records."}
                        </td>
                      </tr>}
                    </tbody>
                  </table>
                </div>
                <div className="admin-table-footer">
                  <span>Page {page} · {totalRows ? `${startRecord}–${endRecord} of ${totalRows} record${totalRows === 1 ? "" : "s"}` : "0 records"}</span>
                  <div>
                    <button type="button" className="outline" disabled={page <= 1 || loading} onClick={() => setPage(current => current - 1)}>
                      <ChevronLeft size={16} aria-hidden="true" /> Previous
                    </button>
                    <button type="button" className="outline" disabled={page >= totalPages || loading} onClick={() => setPage(current => current + 1)}>
                      Next <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}
            </>
          )}
          </div>
        </div>
      </div>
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
  const lookupField = lookupFieldByResource[resource];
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
  } else if (categoryLookup && field === lookupField) {
    control = <select id={id} name={field} value={value} required={required} onChange={e => onChange(e.target.value)}>
      <option value="">{field === "course_id" ? "Select a course" : "Select a category"}</option>
      {options.map(option => <option key={option.id} value={option.id}>{option.name} (#{option.id})</option>)}
    </select>;
  } else if (textareaFields.has(field)) {
    control = <textarea id={id} name={field} value={value} required={required} onChange={e => onChange(e.target.value)} />;
  } else {
    const type = dateFields.has(field) ? "datetime-local"
      : numericFields.has(field) ? "number"
        : field === "email" ? "email"
          : ["youtube_url", "video_url", "website_url", "page_link", "meeting_url"].includes(field) ? "url"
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
    {field === lookupField && !options.length && categoryLookup && <small>{field === "course_id" ? "Create a course first, then select it here." : "Create a category first, then select it here."}</small>}
  </label>;
}

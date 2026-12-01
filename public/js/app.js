const $ = (s) => document.querySelector(s);

const state = {
    page: 'dashboard',
    courses: [],
    students: [],
    templates: []
};

async function api(url, options = {}) {
    const res = await fetch('/api' + url, {
        credentials: 'same-origin',
        ...options,
        headers: {
            ...(options.body instanceof FormData ? {} : {
                'Content-Type': 'application/json'
            }),
            ...(options.headers || {})
        }
    });

    const data = await res.json().catch(() => ({
        message: 'Unexpected server response'
    }));

    if (!res.ok) {
        throw new Error(data.message || 'Request failed');
    }

    return data;
}

function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');

    setTimeout(() => {
        el.classList.remove('show');
    }, 2600);
}

function showLogin() {
    $('#loginView').classList.remove('hidden');
    $('#appView').classList.add('hidden');
}

function showApp(admin) {
    $('#loginView').classList.add('hidden');
    $('#appView').classList.remove('hidden');
    $('#adminName').textContent = admin?.username || 'Administrator';

    navigate('dashboard');
}

$('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    $('#loginMessage').textContent = 'Signing in…';

    const fd = new FormData(e.currentTarget);

    try {
        const d = await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                identifier: fd.get('identifier'),
                password: fd.get('password')
            })
        });

        $('#loginMessage').textContent = '';
        showApp(d.admin);

    } catch (err) {
        $('#loginMessage').textContent = err.message;
    }
});

$('#logoutBtn').addEventListener('click', async () => {
    try {
        await api('/auth/logout', {
            method: 'POST'
        });

        showLogin();
        toast('You have been logged out.');

    } catch (e) {
        toast(e.message);
    }
});

$('#navigation').addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]');

    if (b) {
        navigate(b.dataset.page);
    }
});

const titles = {
    'dashboard': 'Dashboard',
    'students': 'Upload Students',
    'student-list': 'Uploaded Students List',
    'bulk-upload': 'Bulk Student Upload',
    'bulk-list': 'Bulk Student Uploaded List',
    'courses': 'Add Courses',
    'course-list': 'All Courses List',
    'templates': 'Certificate Templates',
    'generate': 'Generate Certificates',
    'certificates': 'Generated Certificates'
};

async function navigate(page) {
    state.page = page;

    $('#pageTitle').textContent = titles[page];

    document.querySelectorAll('.nav-link').forEach((b) => {
        b.classList.toggle('active', b.dataset.page === page);
    });

    try {
        const renderers = {
            dashboard: dashboard,
            students: studentForm,
            'student-list': () => studentList(false),
            'bulk-upload': bulkUpload,
            'bulk-list': () => studentList(true),
            courses: courseForm,
            'course-list': courseList,
            templates: templatePage,
            generate: generatePage,
            certificates: certificateList
        };

        await renderers[page]();

    } catch (e) {
        $('#content').innerHTML = `
            <div class="panel">
                ${escapeHtml(e.message)}
            </div>
        `;
    }
}

function heading(title, desc = '') {
    return `
        <div class="page-heading">
            <div>
                <h3>${title}</h3>
                ${desc ? `<p class="muted">${desc}</p>` : ''}
            </div>
        </div>
    `;
}

async function dashboard() {
    const d = await api('/dashboard');

    $('#content').innerHTML =
        heading(
            'Overview',
            'A live summary of your certificate management system.'
        ) +
        `
        <div class="cards">
            ${[
                ['Total Students', d.counts.students, '♙'],
                ['Total Courses', d.counts.courses, '▣'],
                ['Certificate Templates', d.counts.templates, '▧'],
                ['Generated Certificates', d.counts.certificates, '✧']
            ].map((x) => `
                <div class="stat-card">
                    <div class="stat-top">
                        <span>${x[0]}</span>
                        <span class="stat-icon">${x[2]}</span>
                    </div>
                    <div class="stat-number">${x[1]}</div>
                </div>
            `).join('')}
        </div>

        <div class="panel">
            <h3>Getting started</h3>
            <p class="muted">
                Add courses, register students, upload a certificate
                design and generate certificates from saved records.
            </p>
        </div>
    `;
}

function studentForm() {
    $('#content').innerHTML =
        heading(
            'Add a student',
            'Enter one student record. Student name is required; other fields are optional in this starter schema.'
        ) +
        `
        <form id="studentForm" class="panel">
            <div class="form-grid">
                <label>
                    Student name *
                    <input name="student_name" required>
                </label>

                <label>
                    Email
                    <input name="email" type="email">
                </label>

                <label>
                    Mobile number
                    <input name="mobile">
                </label>

                <label>
                    Enrollment ID
                    <input name="enrollment_id">
                </label>

                <label>
                    Course
                    <select name="course_id" id="studentCourse">
                        <option value="">Select course (optional)</option>
                    </select>
                </label>

                <label>
                    Batch / completion details
                    <input name="batch">
                </label>
            </div>

            <div class="form-actions">
                <button class="primary">Save student</button>
            </div>
        </form>
    `;

    loadCourseOptions('#studentCourse');

    $('#studentForm').onsubmit = async (e) => {
        e.preventDefault();

        try {
            const form = e.currentTarget;
            const obj = Object.fromEntries(new FormData(form));

            await api('/students', {
                method: 'POST',
                body: JSON.stringify(obj)
            });

            form.reset();
            toast('Student added successfully');

        } catch (err) {
            toast(err.message);
        }
    };
}

async function loadCourseOptions(selector) {
    try {
        const d = await api('/courses');

        state.courses = d.courses;

        const el = $(selector);

        if (el) {
            el.innerHTML =
                '<option value="">Select course (optional)</option>' +
                d.courses
                    .filter((c) => c.status === 'active')
                    .map((c) => `
                        <option value="${c.course_id}">
                            ${escapeHtml(c.course_name)}
                        </option>
                    `)
                    .join('');
        }

    } catch (e) {}
}

async function studentList(bulk) {
    const d = await api(
        bulk ? '/students/bulk' : '/students'
    );

    state.students = d.students;

    $('#content').innerHTML =
        heading(
            bulk ? 'Bulk imported students' : 'All students',
            bulk
                ? 'Records created through CSV import.'
                : 'Records entered individually or imported.'
        ) +
        `
        <div class="panel">
            <div class="toolbar">
                <input id="tableSearch" placeholder="Search students…">
            </div>

            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Mobile</th>
                            <th>Enrollment ID</th>
                            <th>Course</th>
                            <th>Source</th>
                            <th>Added</th>
                        </tr>
                    </thead>

                    <tbody id="studentRows">
                        ${studentRows(d.students)}
                    </tbody>
                </table>
            </div>
        </div>
    `;

    $('#tableSearch').oninput = (e) => {
        const q = e.target.value.toLowerCase();

        $('#studentRows').innerHTML = studentRows(
            d.students.filter((s) =>
                [
                    s.student_name,
                    s.email,
                    s.mobile,
                    s.enrollment_id,
                    s.course_name
                ].join(' ').toLowerCase().includes(q)
            )
        );
    };
}

function studentRows(rows) {
    return rows.length
        ? rows.map((s) => `
            <tr>
                <td>${escapeHtml(s.student_name)}</td>
                <td>${escapeHtml(s.email || '—')}</td>
                <td>${escapeHtml(s.mobile || '—')}</td>
                <td>${escapeHtml(s.enrollment_id || '—')}</td>
                <td>${escapeHtml(s.course_name || '—')}</td>
                <td><span class="badge">${s.source}</span></td>
                <td>${new Date(s.created_at).toLocaleDateString()}</td>
            </tr>
        `).join('')
        : `
            <tr>
                <td colspan="7" class="empty">
                    No student records found.
                </td>
            </tr>
        `;
}

function bulkUpload() {
    $('#content').innerHTML =
        heading(
            'Bulk student upload',
            'Upload a CSV file. Required column: student_name. Optional: email, mobile, enrollment_id, batch.'
        ) +
        `
        <form id="bulkForm" class="panel">
            <label>
                Choose CSV file
                <input
                    type="file"
                    name="file"
                    accept=".csv,text/csv"
                    required
                >
            </label>

            <p class="hint">
                Maximum file size: 5 MB. Duplicate email or enrollment IDs
                are reported as rejected rows.
            </p>

            <div class="form-actions">
                <button class="primary">
                    Validate and import CSV
                </button>

                <a class="secondary" href="/sample-students.csv" download>
                    Download sample CSV
                </a>
            </div>
        </form>

        <div id="bulkResult"></div>
    `;

    $('#bulkForm').onsubmit = async (e) => {
        e.preventDefault();

        const fd = new FormData(e.currentTarget);

        try {
            const d = await api('/students/bulk', {
                method: 'POST',
                body: fd
            });

            $('#bulkResult').innerHTML = `
                <div class="panel">
                    <h3>Import result</h3>
                    <p>
                        Total rows: ${d.total} ·
                        Imported: ${d.imported} ·
                        Rejected: ${d.rejected}
                    </p>

                    ${d.rejections.map((r) => `
                        <p class="hint">
                            Row ${r.row}: ${escapeHtml(r.reason)}
                        </p>
                    `).join('')}
                </div>
            `;

            toast('Import finished');

        } catch (err) {
            toast(err.message);
        }
    };
}

function courseForm() {
    $('#content').innerHTML =
        heading(
            'Add a course',
            'Create a course that can be associated with students and certificates.'
        ) +
        `
        <form id="courseForm" class="panel">
            <div class="form-grid">
                <label>
                    Course name *
                    <input name="course_name" required>
                </label>

                <label>
                    Course code
                    <input name="course_code">
                </label>

                <label>
                    Duration
                    <input name="duration" placeholder="e.g. 6 weeks">
                </label>

                <label>
                    Status
                    <select name="status">
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>
                </label>

                <label class="wide">
                    Description
                    <textarea name="description" rows="3"></textarea>
                </label>
            </div>

            <div class="form-actions">
                <button class="primary">Save course</button>
            </div>
        </form>
    `;

    $('#courseForm').onsubmit = async (e) => {
        e.preventDefault();

        try {
            const form = e.currentTarget;

            await api('/courses', {
                method: 'POST',
                body: JSON.stringify(
                    Object.fromEntries(new FormData(form))
                )
            });

            form.reset();
            toast('Course saved');

        } catch (err) {
            toast(err.message);
        }
    };
}

async function courseList() {
    const d = await api('/courses');

    state.courses = d.courses;

    $('#content').innerHTML =
        heading(
            'All courses',
            'Courses available for student association and certificate generation.'
        ) +
        `
        <div class="panel table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Course</th>
                        <th>Code</th>
                        <th>Duration</th>
                        <th>Status</th>
                        <th>Created</th>
                    </tr>
                </thead>

                <tbody>
                    ${d.courses.length
                        ? d.courses.map((c) => `
                            <tr>
                                <td>${escapeHtml(c.course_name)}</td>
                                <td>${escapeHtml(c.course_code || '—')}</td>
                                <td>${escapeHtml(c.duration || '—')}</td>
                                <td><span class="badge">${c.status}</span></td>
                                <td>${new Date(c.created_at).toLocaleDateString()}</td>
                            </tr>
                        `).join('')
                        : `
                            <tr>
                                <td colspan="5" class="empty">
                                    No courses added yet.
                                </td>
                            </tr>
                        `
                    }
                </tbody>
            </table>
        </div>
    `;
}

function templatePage() {
    $('#content').innerHTML =
        heading(
            'Certificate templates',
            'Upload a blank PNG, JPG or SVG certificate design. The uploaded artwork is used as the generated certificate background.'
        ) +
        `
        <form id="templateForm" class="panel">
            <div class="form-grid">
                <label>
                    Template name *
                    <input name="template_name" required>
                </label>

                <label>
                    Orientation
                    <select name="orientation">
                        <option value="landscape">Landscape</option>
                        <option value="portrait">Portrait</option>
                    </select>
                </label>

                <label class="wide">
                    Certificate design image *
                    <input
                        type="file"
                        name="template_file"
                        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
                        required
                    >
                </label>
            </div>

            <div class="form-actions">
                <button class="primary">Save template</button>
            </div>
        </form>

        <div id="templateList"></div>
    `;

    $('#templateForm').onsubmit = async (e) => {
        e.preventDefault();

        try {
            const form = e.currentTarget;

            await api('/templates', {
                method: 'POST',
                body: new FormData(form)
            });

            form.reset();
            toast('Template saved');
            renderTemplateList();

        } catch (err) {
            toast(err.message);
        }
    };

    renderTemplateList();
}

async function renderTemplateList() {
    try {
        const d = await api('/templates');

        $('#templateList').innerHTML = `
            <div class="panel">
                <h3>Available templates</h3>

                <div class="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Orientation</th>
                                <th>Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${d.templates.length
                                ? d.templates.map((t) => `
                                    <tr>
                                        <td>${escapeHtml(t.template_name)}</td>
                                        <td>${t.orientation}</td>
                                        <td><span class="badge">${t.status}</span></td>
                                    </tr>
                                `).join('')
                                : `
                                    <tr>
                                        <td colspan="3" class="empty">
                                            No templates available.
                                        </td>
                                    </tr>
                                `
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        `;

    } catch (e) {
        toast(e.message);
    }
}

async function generatePage() {
    const [sd, cd, td] = await Promise.all([
        api('/students'),
        api('/courses'),
        api('/templates')
    ]);

    $('#content').innerHTML =
        heading(
            'Generate a certificate',
            'Choose saved student, course and active template information.'
        ) +
        `
        <form id="generateForm" class="panel">
            <div class="form-grid">
                <label>
                    Student *
                    <select name="student_id" required>
                        ${sd.students.map((s) => `
                            <option value="${s.student_id}">
                                ${escapeHtml(s.student_name)}
                            </option>
                        `).join('')}
                    </select>
                </label>

                <label>
                    Course *
                    <select name="course_id" required>
                        ${cd.courses
                            .filter((c) => c.status === 'active')
                            .map((c) => `
                                <option value="${c.course_id}">
                                    ${escapeHtml(c.course_name)}
                                </option>
                            `).join('')}
                    </select>
                </label>

                <label>
                    Template *
                    <select name="template_id" required>
                        ${td.templates
                            .filter((t) => t.status === 'active')
                            .map((t) => `
                                <option value="${t.template_id}">
                                    ${escapeHtml(t.template_name)} (${t.orientation})
                                </option>
                            `).join('')}
                    </select>
                </label>

                <label>
                    Completion date
                    <input
                        type="date"
                        name="completion_date"
                        value="${new Date().toISOString().slice(0, 10)}"
                    >
                </label>
            </div>

            <div class="form-actions">
                <button class="primary">Generate certificate</button>
            </div>

            <p class="hint">
                At least one student, active course and active template
                must exist before generation.
            </p>
        </form>

        <div id="generatedResult"></div>
    `;

    $('#generateForm').onsubmit = async (e) => {
        e.preventDefault();

        try {
            const d = await api('/certificates/generate', {
                method: 'POST',
                body: JSON.stringify(
                    Object.fromEntries(new FormData(e.currentTarget))
                )
            });

            $('#generatedResult').innerHTML = `
                <div class="panel">
                    <h3>Certificate generated</h3>
                    <p>${d.certificate_number}</p>

                    <a class="primary" target="_blank" href="${d.file_path}">
                        Open certificate / Print
                    </a>
                </div>
            `;

            toast('Certificate generated');

        } catch (err) {
            toast(err.message);
        }
    };
}

async function certificateList() {
    const d = await api('/certificates');

    $('#content').innerHTML =
        heading(
            'Generated certificates',
            'Review and open previously generated certificates.'
        ) +
        `
        <div class="panel table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Certificate No.</th>
                        <th>Student</th>
                        <th>Course</th>
                        <th>Template</th>
                        <th>Generated</th>
                        <th>File</th>
                    </tr>
                </thead>

                <tbody>
                    ${d.certificates.length
                        ? d.certificates.map((c) => `
                            <tr>
                                <td>${escapeHtml(c.certificate_number)}</td>
                                <td>${escapeHtml(c.student_name)}</td>
                                <td>${escapeHtml(c.course_name)}</td>
                                <td>${escapeHtml(c.template_name)}</td>
                                <td>${new Date(c.generated_at).toLocaleDateString()}</td>
                                <td>
                                    <a class="action" target="_blank" href="${c.file_path}">
                                        Open
                                    </a>
                                </td>
                            </tr>
                        `).join('')
                        : `
                            <tr>
                                <td colspan="6" class="empty">
                                    No certificates generated yet.
                                </td>
                            </tr>
                        `
                    }
                </tbody>
            </table>
        </div>
    `;
}

function escapeHtml(v) {
    return String(v ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[ch]));
}

(async () => {
    try {
        const s = await api('/session');

        if (s.authenticated) {
            showApp(s.admin);
        } else {
            showLogin();
        }

    } catch (e) {
        showLogin();

        $('#loginMessage').textContent =
            'Unable to connect to server. Start the Node.js server and check database settings.';
    }
})();

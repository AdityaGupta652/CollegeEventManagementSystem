
const token = localStorage.getItem('token');
const role = localStorage.getItem('role');

const API_URL = 'http://localhost:3000/api';

let editingEventId = null;

// ==========================================
// 1. PROTECT COORDINATOR DASHBOARD
// ==========================================

if (!token || role !== 'coordinator') {
    window.location.href = 'index.html';
}

// ==========================================
// 2. COMMON API REQUEST FUNCTION
// ==========================================

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            Authorization: `Bearer ${token}`,
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Something went wrong.');
    }

    return data;
}

// ==========================================
// 3. HTML ESCAPING
// ==========================================

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function refreshIcons() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

function eventVisual(event) {
    const text = `${event.event_name || ''} ${event.description || ''}`.toLowerCase();

    if (/hackathon|coding|programming|developer|technology|tech\b/.test(text)) {
        return {
            theme: 'event-cover--tech',
            image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80'
        };
    }

    if (/workshop|training|hands-on|hands on/.test(text)) {
        return {
            theme: 'event-cover--workshop',
            image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80'
        };
    }

    if (/seminar|conference|talk|lecture/.test(text)) {
        return {
            theme: 'event-cover--seminar',
            image: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=80'
        };
    }

    return {
        theme: 'event-cover--campus',
        image: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=80'
    };
}

function setContainerNotice(container, message, type = 'empty') {
    const notice = document.createElement('p');
    notice.className = `${type}-state`;
    notice.textContent = message;
    container.replaceChildren(notice);
}

// ==========================================
// 4. LOGOUT
// ==========================================

document.getElementById('logoutBtn').addEventListener('click', (event) => {
    event.preventDefault();

    localStorage.removeItem('token');
    localStorage.removeItem('role');

    window.location.href = 'index.html';
});

// ==========================================
// 5. CREATE OR UPDATE EVENT
// ==========================================

const createEventForm = document.getElementById('createEventForm');

createEventForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const message = document.getElementById('eventMessage');

    const eventData = {
        event_name: document.getElementById('eventName').value.trim(),
        description: document.getElementById('eventDescription').value.trim(),
        event_date: document.getElementById('eventDate').value,
        venue: document.getElementById('eventVenue').value.trim(),
        capacity: Number(document.getElementById('eventCapacity').value),
        registration_deadline: document.getElementById('registrationDeadline').value
    };

    try {
        const isEditing = editingEventId !== null;

        const data = await apiRequest(
            isEditing ? `/events/${editingEventId}` : '/events',
            {
                method: isEditing ? 'PUT' : 'POST',
                body: JSON.stringify(eventData)
            }
        );

        message.style.color = 'green';
        message.textContent = data.message ||
            (isEditing ? 'Event updated successfully!' : 'Event created successfully!');

        createEventForm.reset();
        editingEventId = null;

        createEventForm.querySelector('button[type="submit"]').textContent = 'Create Event';

        await loadDashboard();

    } catch (error) {
        message.style.color = 'red';
        message.textContent = error.message;

        console.error('Save event error:', error);
    }
});

// ==========================================
// 6. LOAD COORDINATOR EVENTS
// ==========================================

async function loadMyEvents() {
    const container = document.getElementById('myEventsContainer');

    setContainerNotice(container, 'Loading your events...', 'loading');

    const result = await apiRequest('/events/my');
    const events = result.data;

    if (!Array.isArray(events)) {
        throw new Error('Unexpected events response format.');
    }

    document.getElementById('totalEventsCount').textContent = events.length;

    if (events.length === 0) {
        setContainerNotice(container, 'You have not created any events yet.');
        return events;
    }

    container.innerHTML = events.map(event => {
        const visual = eventVisual(event);
        const status = event.status || 'Upcoming';

        return `
            <article class="event-card event-discovery-card coordinator-event-card">
                <div class="event-cover ${visual.theme}">
                    <img src="${visual.image}"
                         alt="${escapeHTML(event.event_name)} event"
                         loading="lazy"
                         onerror="this.hidden=true">
                    <span class="event-cover-label">Your event</span>
                </div>
                <div class="event-card-content">
                    <div class="event-card-heading">
                        <h3>${escapeHTML(event.event_name)}</h3>
                        <span class="status-badge status-badge--upcoming">
                            ${escapeHTML(status)}
                        </span>
                    </div>

                    <p class="event-description">${escapeHTML(event.description || 'No description available.')}</p>

                    <p class="event-meta">
                        <i data-lucide="calendar-days" aria-hidden="true"></i>
                        <strong>Date:</strong> ${escapeHTML(event.event_date || 'Not available')}
                    </p>
                    <p class="event-meta">
                        <i data-lucide="map-pin" aria-hidden="true"></i>
                        <strong>Venue:</strong> ${escapeHTML(event.venue || 'Not available')}
                    </p>
                    <p class="event-meta">
                        <i data-lucide="users-round" aria-hidden="true"></i>
                        <strong>Capacity:</strong> ${escapeHTML(event.capacity ?? 'Not available')}
                    </p>

                    <button class="view-registrations-btn"
                            data-event-id="${escapeHTML(event.event_id)}">
                        <i data-lucide="users-round" aria-hidden="true"></i>
                        View Registrations
                    </button>

                    <div id="registrations-${escapeHTML(event.event_id)}"
                         class="event-registrations"></div>

                    <div class="event-actions">
                        <button class="edit-event-btn"
                                data-event-id="${escapeHTML(event.event_id)}">
                            <i data-lucide="pencil" aria-hidden="true"></i>
                            Edit Event
                        </button>

                        <button class="delete-event-btn"
                                data-event-id="${escapeHTML(event.event_id)}">
                            <i data-lucide="trash-2" aria-hidden="true"></i>
                            Delete Event
                        </button>
                    </div>
                </div>
            </article>
        `;
    }).join('');
    refreshIcons();

    return events;
}

// ==========================================
// 7. EDIT EVENT
// ==========================================

async function editEvent(eventId) {
    try {
        const result = await apiRequest(`/events/${eventId}`);
        const event = result.data;

        if (!event) {
            throw new Error('Event details not found.');
        }

        document.getElementById('eventName').value = event.event_name;

        document.getElementById('eventDescription').value =
            event.description || '';

        document.getElementById('eventDate').value =
            event.event_date ? String(event.event_date).split('T')[0] : '';

        document.getElementById('eventVenue').value = event.venue;

        document.getElementById('eventCapacity').value = event.capacity;

        document.getElementById('registrationDeadline').value =
            event.registration_deadline
                ? String(event.registration_deadline).split('T')[0]
                : '';

        editingEventId = Number(eventId);

        createEventForm.querySelector('button[type="submit"]').textContent =
            'Update Event';

        document.getElementById('eventMessage').textContent =
            'Edit the details and click Update Event.';

        createEventForm.scrollIntoView({ behavior: 'smooth' });

    } catch (error) {
        alert(error.message);
        console.error('Edit event error:', error);
    }
}

// ==========================================
// 8. DELETE EVENT
// ==========================================

async function deleteEvent(eventId) {
    const confirmed = confirm('Are you sure you want to delete this event?');

    if (!confirmed) return;

    try {
        const result = await apiRequest(`/events/${eventId}`, {
            method: 'DELETE'
        });

        alert(result.message || 'Event deleted successfully!');

        await loadDashboard();

    } catch (error) {
        alert(error.message);
        console.error('Delete event error:', error);
    }
}

// ==========================================
// 9. VIEW EVENT REGISTRATIONS
// ==========================================

async function loadEventRegistrations(eventId) {
    const container = document.getElementById(`registrations-${eventId}`);

    container.textContent = 'Loading registrations...';

    try {
        const result = await apiRequest(`/registrations/event/${eventId}`);
        const registrations = result.data;

        if (!Array.isArray(registrations)) {
            throw new Error('Unexpected registration response format.');
        }

        if (registrations.length === 0) {
            setContainerNotice(
                container,
                'No students have registered for this event yet.'
            );
            return;
        }

        container.innerHTML = `
            <h4>Registered Students (${result.count})</h4>

            ${registrations.map(student => `
                <div class="registration-item">

                    <p><strong>Name:</strong> ${escapeHTML(student.name)}</p>

                    <p><strong>USN:</strong> ${escapeHTML(student.usn)}</p>

                    <p><strong>Email:</strong> ${escapeHTML(student.email)}</p>

                    <p><strong>Department:</strong> ${escapeHTML(student.department)}</p>

                    <p><strong>Semester:</strong> ${escapeHTML(student.semester)}</p>

                    <p><strong>Registration Status:</strong>
                        ${escapeHTML(student.registration_status)}
                    </p>

                    <p><strong>Registration Date:</strong>
                        ${escapeHTML(student.registration_date)}
                    </p>

                    <div class="attendance-controls">

                        <label for="attendance-${student.registration_id}">
                            Attendance:
                        </label>

                        <select class="attendance-select"
                                id="attendance-${student.registration_id}">

                            <option value="Present">Present</option>
                            <option value="Absent">Absent</option>

                        </select>

                        <button class="save-attendance-btn"
                                data-registration-id="${student.registration_id}">
                            <i data-lucide="clipboard-check" aria-hidden="true"></i>
                            Save Attendance
                        </button>

                    </div>

                    <button class="issue-certificate-btn"
                            data-registration-id="${student.registration_id}">
                        <i data-lucide="award" aria-hidden="true"></i>
                        Issue Certificate
                    </button>

                </div>
            `).join('')}
        `;
        refreshIcons();

    } catch (error) {
        setContainerNotice(container, error.message, 'error');

        console.error('Load registrations error:', error);
    }
}

// ==========================================
// 10. MARK ATTENDANCE
// ==========================================

async function markAttendance(registrationId, status, button) {
    button.disabled = true;
    button.textContent = 'Saving...';

    try {
        const result = await apiRequest('/attendance', {
            method: 'POST',
            body: JSON.stringify({
                registration_id: Number(registrationId),
                attendance_status: status
            })
        });

        button.textContent = 'Saved';
        button.style.background = '#198754';

        alert(result.message || `Attendance marked ${status}.`);

    } catch (error) {
        button.disabled = false;
        button.textContent = 'Save Attendance';

        alert(error.message);

        console.error('Attendance error:', error);
    }
}

// ==========================================
// 11. ISSUE CERTIFICATE
// ==========================================

async function issueCertificate(registrationId, button) {
    const confirmed = confirm('Issue a certificate to this student?');

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = 'Issuing...';

    const certificateNumber =
        `CC-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    try {
        const result = await apiRequest('/certificates', {
            method: 'POST',
            body: JSON.stringify({
                registration_id: Number(registrationId),
                certificate_number: certificateNumber
            })
        });

        button.textContent = 'Certificate Issued';
        button.style.background = '#198754';

        alert(result.message || 'Certificate issued successfully!');

    } catch (error) {
        button.disabled = false;
        button.textContent = 'Issue Certificate';

        alert(error.message);

        console.error('Certificate error:', error);
    }
}

// ==========================================
// 12. LOAD TOTAL REGISTRATIONS
// ==========================================

async function loadTotalRegistrations(events) {
    const countElement = document.getElementById('totalRegistrationsCount');

    try {
        let totalRegistrations = 0;

        for (const event of events) {
            const result = await apiRequest(
                `/registrations/event/${event.event_id}`
            );

            totalRegistrations += result.count || 0;
        }

        countElement.textContent = totalRegistrations;

    } catch (error) {
        console.error('Error loading total registrations:', error);

        countElement.textContent = '—';
    }
}


// ==========================================
// 13. LOAD EVENT REGISTRATION INSIGHTS
// ==========================================

function renderEventInsights(events, emptyMessage) {
    const container = document.getElementById('eventInsights');

    if (events.length === 0) {
        container.textContent = emptyMessage;
        return;
    }

    container.innerHTML = events.map(event => {
        const category = String(event.registration_category || 'Low').toLowerCase();

        return `
            <div class="insight-card">
                <h3>${escapeHTML(event.event_name)}</h3>
                <p>
                    <strong>Registrations:</strong>
                    ${escapeHTML(event.total_registrations)}
                    ${event.capacity !== undefined
                        ? ` / ${escapeHTML(event.capacity)} capacity`
                        : ''}
                </p>
                ${event.event_date
                    ? `<p><strong>Date:</strong> ${escapeHTML(event.event_date)}</p>`
                    : ''}
                ${event.venue
                    ? `<p><strong>Venue:</strong> ${escapeHTML(event.venue)}</p>`
                    : ''}
                <p>
                    <strong>Popularity:</strong>
                    <span class="insight-category category-${escapeHTML(category)}">
                        ${escapeHTML(event.registration_category || 'Low')}
                    </span>
                </p>
            </div>
        `;
    }).join('');
    refreshIcons();
}

async function loadEventAnalytics(endpoint, emptyMessage, statusMessage) {
    const container = document.getElementById('eventInsights');
    const status = document.getElementById('eventInsightsStatus');

    container.textContent = 'Loading event report...';
    status.textContent = '';

    try {
        const result = await apiRequest(endpoint);
        const events = result.events;

        if (!Array.isArray(events)) {
            throw new Error('Unexpected event report response format.');
        }

        renderEventInsights(events, emptyMessage);
        status.textContent = `${statusMessage} (${events.length} events).`;

    } catch (error) {
        console.error('Event registration report error:', error);
        container.textContent = error.message;
        status.textContent = 'Unable to load the report.';
    }
}

function loadEventInsights() {
    return loadEventAnalytics(
        '/coordinators/event-registration-summary',
        'You have not created any events yet.',
        'Event summary loaded from the database view'
    );
}

document.getElementById('filterEventInsights').addEventListener('click', () => {
    const minimumInput = document.getElementById('minimumRegistrations');
    const minimumRegistrations = minimumInput.value.trim();
    const status = document.getElementById('eventInsightsStatus');

    if (
        minimumRegistrations !== '' &&
        (!/^\d+$/.test(minimumRegistrations) ||
            !Number.isSafeInteger(Number(minimumRegistrations)))
    ) {
        status.textContent = 'Enter a non-negative whole number.';
        return;
    }

    const query = minimumRegistrations === ''
        ? ''
        : `?minRegistrations=${encodeURIComponent(minimumRegistrations)}`;

    loadEventAnalytics(
        `/coordinators/event-registration-summary${query}`,
        'No events meet that registration minimum.',
        'HAVING filter applied'
    );
});

document.getElementById('showAllEventInsights').addEventListener('click', () => {
    document.getElementById('minimumRegistrations').value = '';
    loadEventInsights();
});

document.getElementById('loadRegistrationReport').addEventListener('click', () => {
    loadEventAnalytics(
        '/coordinators/event-registration-report',
        'No events are available for this report.',
        'Stored-procedure report loaded'
    );
});

document.getElementById('showAboveAverageEvents').addEventListener('click', () => {
    loadEventAnalytics(
        '/coordinators/event-insights',
        'No events are at or above the average registration count.',
        'Above-average report loaded'
    );
});

// ==========================================
// 14. LOAD COMPLETE DASHBOARD
// ==========================================


async function loadDashboard() {
    try {
        const events = await loadMyEvents();

        await loadTotalRegistrations(events || []);

        // Load SQL subquery insights
        await loadEventInsights();

    } catch (error) {
        console.error('Dashboard loading error:', error);

        setContainerNotice(
            document.getElementById('myEventsContainer'),
            error.message,
            'error'
        );
    }
}


// ==========================================
// 14. EVENT DELEGATION
// ==========================================

document.getElementById('myEventsContainer').addEventListener('click', (event) => {

    const viewButton = event.target.closest('.view-registrations-btn');

    const editButton = event.target.closest('.edit-event-btn');

    const deleteButton = event.target.closest('.delete-event-btn');

    const attendanceButton = event.target.closest('.save-attendance-btn');

    const certificateButton = event.target.closest('.issue-certificate-btn');

    if (viewButton) {
        loadEventRegistrations(viewButton.dataset.eventId);
    }

    if (editButton) {
        editEvent(editButton.dataset.eventId);
    }

    if (deleteButton) {
        deleteEvent(deleteButton.dataset.eventId);
    }

    if (attendanceButton) {
        const registrationId = attendanceButton.dataset.registrationId;

        const select = document.getElementById(
            `attendance-${registrationId}`
        );

        markAttendance(
            registrationId,
            select.value,
            attendanceButton
        );
    }

    if (certificateButton) {
        issueCertificate(
            certificateButton.dataset.registrationId,
            certificateButton
        );
    }
});

// ==========================================
// 15. INITIAL DASHBOARD LOADING
// ==========================================

loadDashboard();
refreshIcons();

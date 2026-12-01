
const token = localStorage.getItem('token');
const role = localStorage.getItem('role');

const API_URL = 'http://localhost:3000/api';

if (!token || role !== 'student') {
    window.location.href = 'index.html';
}

// Track registered event IDs
let registeredEventIds = new Set();

// HTML safety
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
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

// Format dates
function formatDate(date) {
    if (!date) return 'Not available';

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) {
        return escapeHTML(date);
    }

    return parsedDate.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short'
    });
}

// Logout
const logoutBtn = document.getElementById('logoutBtn');

if (logoutBtn) {
    logoutBtn.addEventListener('click', event => {
        event.preventDefault();

        localStorage.removeItem('token');
        localStorage.removeItem('role');

        window.location.href = 'index.html';
    });
}

// Common API request function
async function fetchStudentData(endpoint, options = {}) {
    const response = await fetch(API_URL + endpoint, {
        ...options,
        headers: {
            ...(options.body ? {
                'Content-Type': 'application/json'
            } : {}),
            Authorization: `Bearer ${token}`,
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Unable to complete request.');
    }

    return data;
}

// Load registrations
async function loadRegistrations() {
    const container = document.getElementById('registrationsContainer');
    const countElement = document.getElementById('myRegistrationsCount');

    try {
        const response = await fetchStudentData('/registrations/my');
        const registrations = response.data;

        if (!Array.isArray(registrations)) {
            throw new Error('Unexpected registrations response.');
        }

        registeredEventIds = new Set(
            registrations.map(item => Number(item.event_id))
        );

        if (countElement) {
            countElement.textContent = registrations.length;
        }

        if (!container) return;

        if (registrations.length === 0) {
            setContainerNotice(
                container,
                'You have not registered for any events yet.'
            );
            return;
        }

        container.innerHTML = registrations.map(registration => `
            <article class="event-card compact-event-card">
                <div class="event-card-heading">
                    <h3>${escapeHTML(registration.event_name)}</h3>
                    <span class="status-badge status-badge--registered">
                        <i data-lucide="circle-check" aria-hidden="true"></i> Registered
                    </span>
                </div>

                <p class="event-meta">
                    <i data-lucide="badge-check" aria-hidden="true"></i>
                    <strong>Registration ID:</strong>
                    ${escapeHTML(registration.registration_id)}
                </p>

                <p class="event-meta">
                    <i data-lucide="clipboard-list" aria-hidden="true"></i>
                    <strong>Status:</strong>
                    ${escapeHTML(registration.registration_status || 'Registered')}
                </p>

                <p class="event-meta">
                    <i data-lucide="calendar-days" aria-hidden="true"></i>
                    <strong>Event Date:</strong>
                    ${formatDate(registration.event_date)}
                </p>

                <p class="event-meta">
                    <i data-lucide="map-pin" aria-hidden="true"></i>
                    <strong>Venue:</strong>
                    ${escapeHTML(registration.venue || 'Not available')}
                </p>

                <p class="event-meta">
                    <i data-lucide="calendar-check" aria-hidden="true"></i>
                    <strong>Registration Date:</strong>
                    ${formatDate(registration.registration_date)}
                </p>
            </article>
        `).join('');
        refreshIcons();

        return registrations;

    } catch (error) {
        if (container) {
            setContainerNotice(container, error.message, 'error');
        }

        console.error('Registrations error:', error);
        throw error;
    }
}

// Load available events
async function loadEvents() {
    const container = document.getElementById('eventsContainer');
    const countElement = document.getElementById('availableEventsCount');

    if (!container) return;

    try {
        setContainerNotice(container, 'Loading events...', 'loading');
        const response = await fetchStudentData('/events');
        const events = response.data;

        if (!Array.isArray(events)) {
            throw new Error('Unexpected events response.');
        }

        if (countElement) {
            countElement.textContent = events.length;
        }

        if (events.length === 0) {
            setContainerNotice(container, 'No events available currently.');
            return;
        }

        container.innerHTML = events.map(event => {
            const alreadyRegistered = registeredEventIds.has(
                Number(event.event_id)
            );
            const visual = eventVisual(event);
            const status = alreadyRegistered
                ? 'Registered'
                : (event.status || 'Upcoming');

            return `
                <article class="event-card event-discovery-card">
                    <div class="event-cover ${visual.theme}">
                        <img src="${visual.image}"
                             alt="${escapeHTML(event.event_name)} event"
                             loading="lazy"
                             onerror="this.hidden=true">
                        <span class="event-cover-label">CampusConnect event</span>
                    </div>
                    <div class="event-card-content">
                        <div class="event-card-heading">
                            <h3>${escapeHTML(event.event_name)}</h3>
                            <span class="status-badge ${alreadyRegistered
                                ? 'status-badge--registered'
                                : 'status-badge--upcoming'}">
                                ${escapeHTML(status)}
                            </span>
                        </div>

                        <p class="event-description">${escapeHTML(
                        event.description || 'No description available.'
                    )}</p>

                    <p class="event-meta">
                        <i data-lucide="calendar-days" aria-hidden="true"></i>
                        <strong>Date:</strong>
                        ${formatDate(event.event_date)}
                    </p>

                    <p class="event-meta">
                        <i data-lucide="map-pin" aria-hidden="true"></i>
                        <strong>Venue:</strong>
                        ${escapeHTML(event.venue || 'Not available')}
                    </p>

                    <p class="event-meta">
                        <i data-lucide="users-round" aria-hidden="true"></i>
                        <strong>Capacity:</strong>
                        ${escapeHTML(event.capacity ?? 'Not available')}
                    </p>

                    <button
                        class="primary-btn register-event-btn"
                        data-event-id="${escapeHTML(event.event_id)}"
                        ${alreadyRegistered ? 'disabled' : ''}
                    >
                        <i data-lucide="${alreadyRegistered ? 'circle-check' : 'plus'}" aria-hidden="true"></i>
                        ${alreadyRegistered
                            ? 'Already Registered'
                            : 'Register Now'}
                    </button>
                    </div>
                </article>
            `;
        }).join('');
        refreshIcons();

    } catch (error) {
        setContainerNotice(container, error.message, 'error');
        console.error('Events error:', error);
    }
}

// Register for an event
async function registerForEvent(eventId, button) {
    if (registeredEventIds.has(Number(eventId))) {
        alert('You are already registered for this event.');
        return;
    }

    try {
        button.disabled = true;
        button.textContent = 'Registering...';

        const response = await fetchStudentData('/registrations', {
            method: 'POST',
            body: JSON.stringify({
                event_id: Number(eventId)
            })
        });

        alert(response.message || 'Successfully registered!');

        // Refresh registrations and event buttons
        await loadRegistrations();
        await loadEvents();

    } catch (error) {
        alert(error.message);
        console.error('Registration error:', error);

        button.disabled = false;
        button.textContent = 'Register Now';
    }
}

// Handle event registration button clicks
const eventsContainer = document.getElementById('eventsContainer');

if (eventsContainer) {
    eventsContainer.addEventListener('click', event => {
        const button = event.target.closest('.register-event-btn');

        if (button && !button.disabled) {
            registerForEvent(button.dataset.eventId, button);
        }
    });
}

// Load attendance
async function loadAttendance() {
    const container = document.getElementById('attendanceContainer');

    if (!container) return;

    try {
        const response = await fetchStudentData('/attendance/my');
        const attendance = response.data;

        if (!Array.isArray(attendance)) {
            throw new Error('Unexpected attendance response.');
        }

        if (attendance.length === 0) {
            setContainerNotice(container, 'No attendance records available yet.');
            return;
        }

        container.innerHTML = attendance.map(record => `
            <article class="event-card compact-event-card">
                <h3>${escapeHTML(
                    record.event_name || 'Event'
                )}</h3>

                <p class="event-meta">
                    <i data-lucide="clipboard-check" aria-hidden="true"></i>
                    <strong>Attendance:</strong>
                    ${escapeHTML(
                        record.attendance_status || 'Not available'
                    )}
                </p>

                <p class="event-meta">
                    <i data-lucide="clock-3" aria-hidden="true"></i>
                    <strong>Marked At:</strong>
                    ${formatDate(record.marked_at)}
                </p>
            </article>
        `).join('');
        refreshIcons();

    } catch (error) {
        setContainerNotice(container, error.message, 'error');
        console.error('Attendance error:', error);
    }
}

// Load certificates


async function loadCertificates() {
    let container = document.getElementById('certificatesContainer');
    const countElement = document.getElementById('myCertificatesCount');

    // Create the Certificates section if it doesn't exist in HTML.
    if (!container) {
        const section = document.createElement('section');
        section.className = 'dashboard-section';

        const heading = document.createElement('h2');
        heading.textContent = 'My Certificates';

        container = document.createElement('div');
        container.id = 'certificatesContainer';

        section.appendChild(heading);
        section.appendChild(container);

        const attendanceContainer =
            document.getElementById('attendanceContainer');

        if (attendanceContainer) {
            const attendanceSection =
                attendanceContainer.closest('section');

            if (attendanceSection) {
                attendanceSection.after(section);
            } else {
                document.body.appendChild(section);
            }
        } else {
            const main = document.querySelector('main');
            (main || document.body).appendChild(section);
        }
    }

    try {
        container.textContent = 'Loading certificates...';

        const response = await fetchStudentData('/certificates/my');
        const certificates = response.data;

        if (!Array.isArray(certificates)) {
            throw new Error('Unexpected certificates response.');
        }

        if (countElement) {
            countElement.textContent = certificates.length;
        }

        if (certificates.length === 0) {
            setContainerNotice(container, 'No certificates issued yet.');
            return;
        }

        container.innerHTML = certificates.map(certificate => `
            <article class="event-card compact-event-card">
                <h3>${escapeHTML(
                    certificate.certificate_number || 'Certificate'
                )}</h3>

                <p class="event-meta">
                    <i data-lucide="badge-check" aria-hidden="true"></i>
                    <strong>Certificate ID:</strong>
                    ${escapeHTML(certificate.certificate_id)}
                </p>

                <p class="event-meta">
                    <i data-lucide="calendar-days" aria-hidden="true"></i>
                    <strong>Issue Date:</strong>
                    ${formatDate(certificate.issue_date)}
                </p>

                <p class="event-meta">
                    <i data-lucide="ticket" aria-hidden="true"></i>
                    <strong>Event:</strong>
                    ${escapeHTML(certificate.event_name || 'Not available')}
                </p>
            </article>
        `).join('');
        refreshIcons();

    } catch (error) {
        setContainerNotice(container, error.message, 'error');

        if (countElement) {
            countElement.textContent = '!';
        }

        console.error('Certificates error:', error);
    }
}



// Initialize student dashboard
async function loadDashboard() {
    try {
        // Load registrations first so event buttons
        // can show the correct registration status.
        await loadRegistrations();

        await Promise.all([
            loadEvents(),
            loadAttendance(),
            loadCertificates()
        ]);

    } catch (error) {
        console.error('Dashboard initialization error:', error);
        await loadEvents();
        await loadAttendance();
        await loadCertificates();
    }
}

loadDashboard();
refreshIcons();

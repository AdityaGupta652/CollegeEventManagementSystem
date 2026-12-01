
const API_URL = 'http://localhost:3000/api';

if (window.lucide) {
    window.lucide.createIcons();
}

// ======================================
// 1. STUDENT AND COORDINATOR LOGIN
// ======================================

const loginForm = document.getElementById('loginForm');

loginForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    const role = document.getElementById('role').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    const message = document.getElementById('message');

    try {

        const endpoint = role === 'student'
            ? '/students/login'
            : '/coordinators/login';

        const response = await fetch(API_URL + endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Login failed');
        }

        localStorage.setItem('token', data.token);
        localStorage.setItem('role', role);

        message.style.color = 'green';
        message.textContent = 'Login successful!';

        if (role === 'student') {
            window.location.href = 'student-dashboard.html';
        } else {
             window.location.href = 'coordinator-dashboard.html';
        }

    } catch (error) {

        message.style.color = 'red';
        message.textContent = error.message;

        console.error('Login error:', error);
    }
});


// ======================================
// 2. STUDENT REGISTRATION
// ======================================

const studentRegisterForm =
    document.getElementById('studentRegisterForm');

studentRegisterForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    const message =
        document.getElementById('studentRegisterMessage');

    const studentData = {

        name: document.getElementById('studentName').value.trim(),

        usn: document.getElementById('studentUsn').value.trim(),

        email: document.getElementById('studentEmail').value.trim(),

        password: document.getElementById('studentPassword').value,

        department: document.getElementById('studentDepartment').value.trim(),

        semester: Number(document.getElementById('semester').value)

    };

    try {

        const response = await fetch(API_URL + '/students', {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(studentData)

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Student registration failed');
        }

        message.style.color = 'green';

        message.textContent =
            'Student registered successfully! You can now login.';

        studentRegisterForm.reset();

    } catch (error) {

        message.style.color = 'red';

        message.textContent = error.message;

        console.error('Student registration error:', error);

    }

});


// ======================================
// 3. COORDINATOR REGISTRATION
// ======================================

const coordinatorRegisterForm =
    document.getElementById('coordinatorRegisterForm');

coordinatorRegisterForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    const message =
        document.getElementById('coordinatorRegisterMessage');

    const coordinatorData = {

        name: document.getElementById('coordinatorName').value.trim(),

        email: document.getElementById('coordinatorEmail').value.trim(),

        password: document.getElementById('coordinatorPassword').value,

        department: document.getElementById('coordinatorDepartment').value.trim()

    };

    try {

        const response = await fetch(
            API_URL + '/coordinators/register',
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify(coordinatorData)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Coordinator registration failed');
        }

        message.style.color = 'green';

        message.textContent =
            'Coordinator registered successfully! You can now login.';

        coordinatorRegisterForm.reset();

    } catch (error) {

        message.style.color = 'red';

        message.textContent = error.message;

        console.error('Coordinator registration error:', error);

    }

});

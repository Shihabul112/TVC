// --- Google Sheets Configuration ---
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwssw6jKnDuZ_bJDvzglva74XC2NSJZPytpzysP0MpxL_5ppeZbvH_p30aZvSdtSVCMxw/exec";


// --- View Management & Profile Injection ---
const views = document.querySelectorAll('.view-container');
const profileComponent = document.getElementById('profile-component').firstElementChild.cloneNode(true);

const menuView = document.getElementById('menu-view');
if (!menuView.querySelector('.profile-container')) {
    menuView.prepend(profileComponent.cloneNode(true));
    document.getElementById('form-view').querySelector('.flex.justify-between').appendChild(profileComponent.cloneNode(true));
    document.getElementById('submissions-view').querySelector('.flex.justify-between').appendChild(profileComponent.cloneNode(true));
}


function showView(viewId) {
    views.forEach(view => view.classList.remove('active-view'));
    document.getElementById(viewId).classList.add('active-view');
}

// --- Login Logic ---
const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const errorMessage = document.getElementById('error-message');
const users = { "misba@gmail.com": "Cinextvc", "admin@gmail.com": "123456789", "admin2@gmail.com": "123456789", "Shihabul@gmail.com": "12345678" };
let currentUserEmail = null;

loginForm.addEventListener('submit', function(e) {
    e.preventDefault();
    if (users[emailInput.value] && users[emailInput.value] === passwordInput.value) {
        errorMessage.textContent = '';
        document.querySelectorAll('.user-email').forEach(el => el.textContent = emailInput.value);
        currentUserEmail = emailInput.value;
        sessionStorage.setItem('tvc_current_email', currentUserEmail);
        showView('menu-view');
    } else {
        errorMessage.textContent = 'Invalid email or password.';
    }
});

// --- Logout & Profile Dropdown Logic ---
function logout() {
    emailInput.value = '';
    passwordInput.value = '';
    errorMessage.textContent = '';
    currentUserEmail = null;
    sessionStorage.removeItem('tvc_current_email');
    showView('login-view');
}

document.body.addEventListener('click', (e) => {
    const profileContainer = e.target.closest('.profile-container');
    document.querySelectorAll('.profile-dropdown').forEach(dropdown => {
        if (!profileContainer || !dropdown.isSameNode(profileContainer.querySelector('.profile-dropdown'))) {
           dropdown.classList.add('hidden');
        }
    });
    if (profileContainer) {
        const dropdown = profileContainer.querySelector('.profile-dropdown');
        if (e.target.closest('.profile-button')) dropdown.classList.toggle('hidden');
        if (e.target.closest('.logout-button')) logout();
    }
});

// --- Navigation Logic ---
document.getElementById('go-to-form').addEventListener('click', () => showView('form-view'));
document.getElementById('go-to-submissions').addEventListener('click', () => {
    loadAndRenderUserSubmissions();
    showView('submissions-view');
});
document.querySelectorAll('.back-to-menu-button').forEach(button => {
    button.addEventListener('click', () => showView('menu-view'));
});

// --- Toast Notification Logic ---
function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toast-container');
    const bgColor = type === 'success' ? 'bg-green-600' : 'bg-red-600';
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-triangle';
    const toast = document.createElement('div');
    toast.className = `toast flex items-center w-full max-w-xs p-4 mb-4 text-white ${bgColor} rounded-lg shadow-lg`;
    toast.innerHTML = `<div class="inline-flex items-center justify-center flex-shrink-0 w-8 h-8 text-white"><i class="fas ${icon}"></i></div><div class="ml-3 text-sm font-normal">${message}</div>`;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
}

// --- Form Logic ---
const hallConfig = { 'BCDL': 5, 'BMM': 1, 'SS': 3, 'SKS': 3, 'SONY': 3, 'CPOINT': 4, 'BALI': 3 };
const form = document.getElementById('placementForm');
const branchCheckboxContainer = document.getElementById('branch-checkbox-container');
const hallSectionsContainer = document.getElementById('hall-sections');
const durationInput = document.getElementById('duration');
const durationError = document.getElementById('duration-error');
const modal = document.getElementById('confirmation-modal');
const modalContent = document.getElementById('modal-content');
const summaryContainer = document.getElementById('summary-content');
const editButton = document.getElementById('edit-button');
const confirmButton = document.getElementById('confirm-submit-button');
const confirmText = document.getElementById('confirm-text');
const confirmSpinner = document.getElementById('confirm-spinner');
const closeModalButton = document.getElementById('close-modal-button');

const beforeCheck = document.getElementById('placement_before_check');
const intermissionCheck = document.getElementById('placement_intermission_check');
const beforeSpots = document.getElementById('before_spots');
const intermissionSpots = document.getElementById('intermission_spots');

let submissionData = {};

// Restore logged-in email if present (page reloads)
const restoredEmail = sessionStorage.getItem('tvc_current_email');
if (restoredEmail) {
    currentUserEmail = restoredEmail;
    document.querySelectorAll('.user-email').forEach(el => el.textContent = currentUserEmail);
}

function attachHallEventListenersForSection(sectionEl) {
    const allCheckbox = sectionEl.querySelector('.hall_all');
    const container = sectionEl.querySelector('.halls-container');
    if (allCheckbox) allCheckbox.addEventListener('change', (e) => container.querySelectorAll('.hall-checkbox').forEach(cb => cb.checked = e.target.checked));
    container.querySelectorAll('.hall-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', () => {
            if (allCheckbox) {
                const all = container.querySelectorAll('.hall-checkbox').length;
                const checked = container.querySelectorAll('.hall-checkbox:checked').length;
                allCheckbox.checked = all > 0 && all === checked;
            }
        });
    });
}

function updateHallSections() {
    const selectedBranches = Array.from(branchCheckboxContainer.querySelectorAll('input[name="branch"]:checked')).map(cb => cb.value);
    if (selectedBranches.length === 0) {
        hallSectionsContainer.innerHTML = '<p class="text-sm text-gray-500">Please select one or more branches.</p>';
        return;
    }
    let html = '';
    selectedBranches.forEach(branch => {
        const count = hallConfig[branch] || 0;
        if (count > 0) {
            html += `<div class="p-3 border rounded-lg" data-branch="${branch}">
                        <div class="flex items-center justify-between mb-2">
                            <span class="text-sm font-medium text-gray-800">${branch} Halls</span>
                            ${count > 1 ? '<label class="flex items-center text-indigo-600"><input type="checkbox" class="form-checkbox hall_all"><span class="ml-2 text-sm font-medium">All</span></label>' : ''}
                        </div>
                        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 halls-container">
                            ${Array.from({ length: count }, (_, i) => {
                                const n = i + 1;
                                return `<label class=\"flex items-center\"><input type=\"checkbox\" name=\"hall_number_${branch}\" value=\"${n}\" class=\"form-checkbox hall-checkbox\"><span class=\"ml-2 text-sm text-gray-800\">Hall #${n}</span></label>`;
                            }).join('')}
                        </div>
                    </div>`;
        }
    });
    hallSectionsContainer.innerHTML = html || '<p class="text-sm text-gray-500">No halls available for selected branches.</p>';
    hallSectionsContainer.querySelectorAll('[data-branch]').forEach(section => attachHallEventListenersForSection(section));
}

beforeCheck.addEventListener('change', () => {
    beforeSpots.disabled = !beforeCheck.checked;
    beforeSpots.required = beforeCheck.checked;
    if (!beforeCheck.checked) beforeSpots.value = '';
});
intermissionCheck.addEventListener('change', () => {
    intermissionSpots.disabled = !intermissionCheck.checked;
    intermissionSpots.required = intermissionCheck.checked;
    if (!intermissionCheck.checked) intermissionSpots.value = '';
});

if (branchCheckboxContainer) {
    branchCheckboxContainer.addEventListener('change', updateHallSections);
}
updateHallSections();

const today = new Date().toISOString().split('T')[0];
document.getElementById('schedule_date').value = today;

durationInput.addEventListener('input', () => {
    const regex = /^\d{2}:(?:[0-5]\d):(?:[0-5]\d)$/;
    if (durationInput.value && !regex.test(durationInput.value)) {
        durationError.textContent = 'Invalid format. Use HH:MM:SS.';
        durationInput.classList.add('is-invalid');
    } else {
        durationError.textContent = '';
        durationInput.classList.remove('is-invalid');
    }
});

const showModal = () => {
    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.add('flex');
        modal.classList.remove('opacity-0');
        modalContent.classList.remove('scale-95', 'opacity-0');
    }, 10);
};

const hideModal = () => {
    modalContent.classList.add('scale-95', 'opacity-0');
    modal.classList.add('opacity-0');
    setTimeout(() => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }, 300);
};

form.addEventListener('submit', (e) => {
    e.preventDefault();
    let isValid = true;

    document.querySelectorAll('.form-error').forEach(el => el.remove());

    // Validate: at least one branch and at least one hall per selected branch
    const selectedBranches = Array.from(branchCheckboxContainer.querySelectorAll('input[name="branch"]:checked')).map(cb => cb.value);
    if (selectedBranches.length === 0) {
        isValid = false;
        const err = document.createElement('p');
        err.className = 'text-xs text-red-600 mt-2 form-error';
        err.textContent = 'Please select at least one branch.';
        branchCheckboxContainer.parentElement.appendChild(err);
    }
    selectedBranches.forEach(branch => {
        const section = hallSectionsContainer.querySelector(`[data-branch="${branch}"]`);
        const selectedHalls = section ? section.querySelectorAll(`input[name="hall_number_${branch}"]:checked`).length : 0;
        if (selectedHalls === 0) {
            isValid = false;
            const hallError = document.createElement('p');
            hallError.className = 'text-xs text-red-600 mt-2 form-error';
            hallError.textContent = `Please select at least one hall for ${branch}.`;
            section.appendChild(hallError);
        }
    });

    if (!beforeCheck.checked && !intermissionCheck.checked) {
        isValid = false;
        const placementError = document.createElement('p');
        placementError.className = 'text-xs text-red-600 mt-2 form-error';
        placementError.textContent = 'Please select at least one placement type.';
        document.getElementById('placement-container').appendChild(placementError);
    }

    // Validate spot counts when corresponding placement is selected
    if (beforeCheck.checked && (!beforeSpots.value || Number(beforeSpots.value) < 1)) {
        isValid = false;
        const err = document.createElement('p');
        err.className = 'text-xs text-red-600 mt-2 form-error';
        err.textContent = 'Enter at least 1 spot for Before.';
        beforeSpots.parentElement.appendChild(err);
    }
    if (intermissionCheck.checked && (!intermissionSpots.value || Number(intermissionSpots.value) < 1)) {
        isValid = false;
        const err = document.createElement('p');
        err.className = 'text-xs text-red-600 mt-2 form-error';
        err.textContent = 'Enter at least 1 spot for Intermission.';
        intermissionSpots.parentElement.appendChild(err);
    }

    // Validate date order: Closing Date >= Schedule Date (if provided)
    const scheduleDateVal = document.getElementById('schedule_date').value;
    const closingDateVal = document.getElementById('closing_date').value;
    if (closingDateVal && closingDateVal < scheduleDateVal) {
        isValid = false;
        showToast('Closing Date cannot be before Schedule Date.', 'error');
    }

    if (!form.checkValidity() || !isValid) {
        form.reportValidity();
        return;
    }

    const formData = new FormData(form);
    const placements = Array.from(formData.getAll('placement'));
    const selectedBranchesSubmit = Array.from(branchCheckboxContainer.querySelectorAll('input[name="branch"]:checked')).map(cb => cb.value);
    const branchHalls = {};
    selectedBranchesSubmit.forEach(branch => {
        const halls = Array.from(hallSectionsContainer.querySelectorAll(`input[name="hall_number_${branch}"]:checked`)).map(cb => cb.value);
        branchHalls[branch] = halls;
    });

    submissionData = {
        "Timestamp": new Date().toLocaleString(),
        "Branch": selectedBranchesSubmit.join(', '),
        "Halls": Object.entries(branchHalls).map(([b, hs]) => `${b}: ${hs.join(', ')}`).join(' | '),
        "Placement": placements.join(' & ') || 'N/A',
        "BeforeSpots": parseInt(formData.get('before_spots')) || 0,
        "IntermissionSpots": parseInt(formData.get('intermission_spots')) || 0,
        "ProductName": formData.get('product_name'),
        "Company": formData.get('company'),
        "BookedBy": formData.get('booked_by'),
        "PONumber": formData.get('po_number'),
        "Duration": formData.get('duration'),
        "ScheduleDate": formData.get('schedule_date'),
        "ClosingDate": formData.get('closing_date') || null,
        "Remarks": formData.get('remarks') || '',
        "Email": currentUserEmail || emailInput.value || '',
    };

    const summaryHTML = Object.entries(submissionData)
        .filter(([key]) => key !== 'Timestamp')
        .map(([key, value]) => `<div class="flex flex-col sm:flex-row justify-between py-1"><strong class="font-medium text-gray-600">${key.replace(/([A-Z])/g, ' $1').trim()}:</strong><span class="text-right">${value}</span></div>`)
        .join('');

    summaryContainer.innerHTML = summaryHTML;
    showModal();
});

editButton.addEventListener('click', hideModal);
closeModalButton.addEventListener('click', hideModal);

// --- Final Submission to Google Sheet ---
confirmButton.addEventListener('click', () => {
    if (!SCRIPT_URL || SCRIPT_URL === "PASTE_YOUR_WEB_APP_URL_HERE") {
        showToast("Google Script URL is not configured.", "error");
        return;
    }
    
    confirmText.classList.add('hidden');
    confirmSpinner.classList.remove('hidden');
    confirmButton.disabled = true;

    // Create a FormData object to send the data.
    const formData = new FormData();
    for (const key in submissionData) {
        formData.append(key, submissionData[key]);
    }

    // Use a POST request with FormData, which does not trigger a CORS preflight. Add timeout.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    fetch(SCRIPT_URL, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
    })
    .then(async response => {
        const text = await response.text();
        if (!response.ok) {
            throw new Error(`Network error: ${response.statusText} - ${text}`);
        }
        try { return JSON.parse(text); }
        catch {
            return { result: text && text.toLowerCase().includes('success') ? 'success' : 'error', raw: text };
        }
    })
    .then(data => {
        if(data.result === "success") {
            console.log('Success:', data);
            showToast('Submission sent to Google Sheet!');
            form.reset();
            updateHallSections();
            document.getElementById('schedule_date').value = today;
            beforeSpots.disabled = true;
            intermissionSpots.disabled = true;
            // Clear validation UI
            durationError.textContent = '';
            durationInput.classList.remove('is-invalid');
            document.querySelectorAll('.form-error').forEach(el => el.remove());
            
            const submissions = JSON.parse(localStorage.getItem('tvcSubmissions')) || [];
            submissions.unshift(submissionData);
            if (submissions.length > 10) submissions.pop();
            localStorage.setItem('tvcSubmissions', JSON.stringify(submissions));
        } else {
            throw new Error(data.error || 'Unknown error from Google Script.');
        }
    })
    .catch(error => {
        console.error('Error submitting to Google Sheet:', error);
        showToast('Could not send data. Check console.', 'error');
    })
    .finally(() => {
        clearTimeout(timeoutId);
        hideModal();
         setTimeout(() => {
            confirmText.classList.remove('hidden');
            confirmSpinner.classList.add('hidden');
            confirmButton.disabled = false;
        }, 500);
    });
});


function renderSubmissions(filterEmail) {
    const container = document.getElementById('submissions-list-container');
    let submissions = JSON.parse(localStorage.getItem('tvcSubmissions')) || [];
    if (filterEmail) {
        submissions = submissions.filter(s => (s && String(s.Email || '').toLowerCase()) === String(filterEmail).toLowerCase());
    }

    if (submissions.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-500">No submissions found.</p>';
        return;
    }
    
    const tableHeaders = Object.keys(submissions[0]);
    let tableHTML = '<table class="min-w-full divide-y divide-gray-200"><thead><tr>';
    tableHeaders.forEach(header => {
        tableHTML += `<th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">${header.replace(/([A-Z])/g, ' $1').trim()}</th>`;
    });
    tableHTML += '</tr></thead><tbody class="bg-white divide-y divide-gray-200">';

    const display = (v) => (v === null || v === '' ? '-' : v);
    submissions.forEach(submission => {
        tableHTML += '<tr>';
        tableHeaders.forEach(header => {
            tableHTML += `<td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">${display(submission[header])}</td>`;
        });
        tableHTML += '</tr>';
    });

    tableHTML += '</tbody></table>';
    container.innerHTML = tableHTML;
}


// Load from server (Google Sheet) and render current user's submissions
async function loadAndRenderUserSubmissions() {
    const container = document.getElementById('submissions-list-container');
    const email = currentUserEmail || sessionStorage.getItem('tvc_current_email');
    container.innerHTML = '<p class="text-center text-gray-500">Loading...</p>';

    // Fallback renderer
    const renderFallback = () => {
        renderSubmissions(email);
    };

    if (!SCRIPT_URL) {
        renderFallback();
        return;
    }

    try {
        // Helper to fetch rows with optional email filter
        const fetchRows = async (emailFilter) => {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 15000);
            const url = new URL(SCRIPT_URL);
            if (emailFilter) url.searchParams.set('email', emailFilter);
            const res = await fetch(url.toString(), { method: 'GET', signal: controller.signal, headers: { 'Accept': 'application/json' } });
            clearTimeout(timeoutId);
            const text = await res.text();
            if (!res.ok) throw new Error(text || 'Failed to fetch');
            let data; try { data = JSON.parse(text); } catch { data = text; }
            return data && Array.isArray(data.rows) ? data.rows : null;
        };

        // Enforce user isolation: only fetch rows for the current user's email
        if (!email) {
            container.innerHTML = '<p class="text-center text-gray-500">No submissions found.</p>';
            return;
        }
        const rows = await fetchRows(email);

        if (!rows) {
            renderFallback();
            return;
        }

        if (rows.length === 0) {
            container.innerHTML = '<p class="text-center text-gray-500">No submissions found.</p>';
            return;
        }

        const display = (v) => (v === null || v === '' ? '-' : v);
        const headers = Object.keys(rows[0]);
        let tableHTML = '<table class="min-w-full divide-y divide-gray-200"><thead><tr>';
        headers.forEach(h => { tableHTML += `<th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">${h.replace(/([A-Z])/g, ' $1').trim()}</th>`; });
        tableHTML += '</tr></thead><tbody class="bg-white divide-y divide-gray-200">';
        rows.forEach(row => {
            tableHTML += '<tr>';
            headers.forEach(h => { tableHTML += `<td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">${display(row[h])}</td>`; });
            tableHTML += '</tr>';
        });
        tableHTML += '</tbody></table>';
        container.innerHTML = tableHTML;
    } catch (err) {
        console.error('Failed to load from server, falling back to localStorage:', err);
        renderFallback();
    }
}


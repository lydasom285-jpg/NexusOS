
        // --- State Management ---
        const DB_KEYS = {
            STUDENTS: 'nexus_students',
            ATTENDANCE: 'nexus_attendance'
        };

        let students = JSON.parse(localStorage.getItem(DB_KEYS.STUDENTS)) || [];
        let attendanceRecords = JSON.parse(localStorage.getItem(DB_KEYS.ATTENDANCE)) || {};

        // --- Initialization ---
        document.addEventListener('DOMContentLoaded', () => {
            // Set default date to today
            document.getElementById('attendance-date').valueAsDate = new Date();
            
            updateDashboard();
            renderStudentList();
            setupClock();
            
            if(students.length === 0) {
               showToast("System Init: No data found. Add students.");
            }

            // Load attendance for today by default
            loadAttendanceForDate(document.getElementById('attendance-date').value);
        });

        // --- Navigation ---
        function switchView(viewId) {
            // Update Title
            const titles = {
                'dashboard': 'Dashboard_Overview',
                'roster': 'Class_Roster_Management',
                'attendance': 'Attendance_Console',
                'logs': 'Data_Logs_&_Reports'
            };
            document.getElementById('page-title').innerText = titles[viewId];

            // Hide all sections
            document.getElementById('view-dashboard').classList.add('hidden');
            document.getElementById('view-roster').classList.add('hidden');
            document.getElementById('view-attendance').classList.add('hidden');
            document.getElementById('view-logs').classList.add('hidden');

            // Show target
            document.getElementById(`view-${viewId}`).classList.remove('hidden');

            // Update Nav Classes
            document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
            document.getElementById(`nav-${viewId}`).classList.add('active');

            // Trigger Specific Loads
            if(viewId === 'dashboard') updateDashboard();
            if(viewId === 'attendance') loadAttendanceForDate(document.getElementById('attendance-date').value);
            if(viewId === 'logs') renderLogs();
        }

        // --- Clock ---
        function setupClock() {
            setInterval(() => {
                const now = new Date();
                document.getElementById('system-clock').innerText = now.toLocaleTimeString('en-GB');
            }, 1000);
        }

        // --- Toast Notification ---
        function showToast(msg) {
            const toast = document.getElementById('toast');
            document.getElementById('toast-msg').innerText = msg;
            toast.classList.add('show');
            setTimeout(() => {
                toast.classList.remove('show');
            }, 3000);
        }

        // --- Student Management (CRUD) ---
        document.getElementById('add-student-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const id = document.getElementById('new-id').value.trim();
            const name = document.getElementById('new-name').value.trim();

            if(students.some(s => s.id === id)) {
                alert('Error: Student ID already exists.');
                return;
            }

            students.push({ id, name });
            saveStudents();
            
            // Reset form
            document.getElementById('new-id').value = '';
            document.getElementById('new-name').value = '';
            
            renderStudentList();
            showToast(`Entry Created: ${name}`);
        });

        function deleteStudent(id) {
            if(confirm('Are you sure you want to delete this record?')) {
                students = students.filter(s => s.id !== id);
                saveStudents();
                renderStudentList();
                showToast('Record Deleted');
            }
        }

        function saveStudents() {
            localStorage.setItem(DB_KEYS.STUDENTS, JSON.stringify(students));
            updateDashboard();
        }

        function renderStudentList() {
            const tbody = document.getElementById('student-table-body');
            document.getElementById('roster-count').innerText = `${students.length} RECORDS`;
            tbody.innerHTML = '';

            students.forEach(s => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td class="text-warning" style="font-family: monospace;">${s.id}</td>
                    <td style="color: white;">${s.name}</td>
                    <td class="text-right">
                        <button onclick="deleteStudent('${s.id}')" class="btn-link" style="color: var(--alert-red);">[DELETE]</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        // --- Attendance Logic ---
        const dateInput = document.getElementById('attendance-date');
        dateInput.addEventListener('change', (e) => {
            loadAttendanceForDate(e.target.value);
        });

        function loadAttendanceForDate(date) {
            const tbody = document.getElementById('attendance-table-body');
            tbody.innerHTML = '';
            
            const emptyMsg = document.getElementById('empty-roster-msg');
            if(students.length === 0) {
                emptyMsg.classList.remove('hidden');
                return;
            } else {
                emptyMsg.classList.add('hidden');
            }

            // Check if record exists
            const record = attendanceRecords[date] || {};
            const isNew = !attendanceRecords[date];

            document.getElementById('attendance-status-indicator').innerText = isNew ? ">> NEW RECORD SESSION" : ">> EDITING EXISTING RECORD";
            document.getElementById('attendance-status-indicator').style.color = isNew ? "#F4E603" : "#00ff41";

            students.forEach(s => {
                const status = record[s.id] || 'unmarked'; // unmarked, Present, Absent, Late
                
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td class="text-muted" style="font-family: monospace;">${s.id}</td>
                    <td style="color: white;">${s.name}</td>
                    <td class="text-center">
                        <div class="flex justify-between" style="max-width: 120px; margin: 0 auto;">
                            <label>
                                <input type="radio" name="att-${s.id}" value="Present" class="attendance-radio status-p" ${status === 'Present' ? 'checked' : ''}>
                                <span class="attendance-label">P</span>
                            </label>
                            <label>
                                <input type="radio" name="att-${s.id}" value="Absent" class="attendance-radio status-a" ${status === 'Absent' ? 'checked' : ''}>
                                <span class="attendance-label">A</span>
                            </label>
                            <label>
                                <input type="radio" name="att-${s.id}" value="Late" class="attendance-radio status-l" ${status === 'Late' ? 'checked' : ''}>
                                <span class="attendance-label">L</span>
                            </label>
                        </div>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        function markAll(status) {
            students.forEach(s => {
                const radios = document.getElementsByName(`att-${s.id}`);
                radios.forEach(r => {
                    if(r.value === status) r.checked = true;
                });
            });
            showToast(`All marked as ${status}`);
        }

        function saveAttendance() {
            const date = document.getElementById('attendance-date').value;
            if(!date) {
                alert("Please select a date.");
                return;
            }

            const currentRecord = {};
            let filledCount = 0;

            students.forEach(s => {
                const radios = document.getElementsByName(`att-${s.id}`);
                let val = null;
                radios.forEach(r => { if(r.checked) val = r.value; });
                if(val) {
                    currentRecord[s.id] = val;
                    filledCount++;
                }
            });

            if(filledCount === 0) {
                showToast("Warning: No status marked.");
                return;
            }

            attendanceRecords[date] = currentRecord;
            localStorage.setItem(DB_KEYS.ATTENDANCE, JSON.stringify(attendanceRecords));
            
            showToast("Data Saved");
            updateDashboard();
        }

        // --- Data Logs & Reports ---
        function renderLogs() {
            const tbody = document.getElementById('logs-table-body');
            tbody.innerHTML = '';

            // Sort dates descending
            const dates = Object.keys(attendanceRecords).sort().reverse();

            if(dates.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" class="text-center" style="padding: 2rem; color: #555;">NO DATA LOGS FOUND</td></tr>';
                return;
            }

            dates.forEach(date => {
                const rec = attendanceRecords[date];
                const total = Object.keys(rec).length; // Only counts marked students
                let p = 0, a = 0, l = 0;

                Object.values(rec).forEach(status => {
                    if(status === 'Present') p++;
                    if(status === 'Absent') a++;
                    if(status === 'Late') l++;
                });

                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td style="color: white; font-family: monospace;">${date}</td>
                    <td class="text-muted">${total}</td>
                    <td class="text-success font-bold">${p}</td>
                    <td class="text-danger font-bold">${a}</td>
                    <td class="text-warning font-bold">${l}</td>
                    <td class="text-right">
                        <button onclick="deleteLog('${date}')" class="btn-link" style="font-size: 0.7rem;">DEL</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        function deleteLog(date) {
            if(confirm(`Delete logs for ${date}?`)) {
                delete attendanceRecords[date];
                localStorage.setItem(DB_KEYS.ATTENDANCE, JSON.stringify(attendanceRecords));
                renderLogs();
                updateDashboard();
                showToast("Log Entry Deleted");
            }
        }

        // --- Dashboard Stats ---
        function updateDashboard() {
            // 1. Total Students
            document.getElementById('stat-total-students').innerText = students.length;

            // 2. System Records
            const dates = Object.keys(attendanceRecords);
            document.getElementById('stat-total-records').innerText = dates.length;

            // 3. Today's Percentage (or latest date)
            if(dates.length > 0) {
                const latestDate = dates.sort().reverse()[0];
                const rec = attendanceRecords[latestDate];
                const totalMarked = Object.keys(rec).length;
                let present = 0;
                Object.values(rec).forEach(v => { if(v === 'Present' || v === 'Late') present++; });
                
                const percent = totalMarked > 0 ? Math.round((present / totalMarked) * 100) : 0;
                document.getElementById('stat-present-today').innerText = `${percent}%`;
            } else {
                document.getElementById('stat-present-today').innerText = "0%";
            }
        }

        // --- Utilities ---
        function hardReset() {
            const code = prompt("Type 'RESET' to wipe all data:");
            if(code === 'RESET') {
                localStorage.clear();
                location.reload();
            }
        }

        function exportToCSV() {
            let csvContent = "data:text/csv;charset=utf-8,";
            csvContent += "Date,StudentID,Name,Status\r\n";

            const dates = Object.keys(attendanceRecords).sort();
            dates.forEach(date => {
                const rec = attendanceRecords[date];
                students.forEach(s => {
                    if(rec[s.id]) {
                        csvContent += `${date},${s.id},${s.name},${rec[s.id]}\r\n`;
                    }
                });
            });

            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", "nexus_attendance_export.csv");
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }


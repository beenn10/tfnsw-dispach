// Note: The Firebase initialization MUST be in the <head> section above, not here.

const loginPage = document.getElementById('login-page');
        const appHeader = document.getElementById('app-header');
        const appContent = document.getElementById('app-content');
        const dispatchDashboard = document.getElementById('dispatch-dashboard');
        const operatorDashboard = document.getElementById('operator-dashboard');
        const headerTitle = document.getElementById('header-title');
        const fleetList = document.getElementById('fleet-list'); // Used for real-time updates

        // 1. LOGIN HANDLER
        document.getElementById('login-form').addEventListener('submit', function(event) {
            event.preventDefault(); 
            const email = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;

            auth.signInWithEmailAndPassword(email, password)
                .then((userCredential) => {
                    // Successful login
                    const user = userCredential.user;
                    checkUserRole(user.uid);
                })
                .catch((error) => {
                    // Handle errors (e.g., wrong password, user not found)
                    alert(`Login Failed: ${error.message}`);
                });
        });

        // 2. ROLE CHECKER (Uses Realtime Database)
        function checkUserRole(uid) {
            database.ref('/roles/' + uid).once('value')
                .then((snapshot) => {
                    const role = snapshot.val();
                    if (role) {
                        showDashboard(role, uid);
                    } else {
                        alert('Access Denied: Your user role is not defined in the system.');
                        auth.signOut();
                    }
                })
                .catch(error => {
                    alert('Database Error: Could not check user role.');
                    auth.signOut();
                });
        }

        // 3. DASHBOARD DISPLAY
        function showDashboard(role, uid) {
            // Hide login, show app
            loginPage.classList.add('hidden');
            appHeader.classList.remove('hidden');
            appContent.classList.remove('hidden');

            if (role === 'dispatch' || role === 'manager') {
                dispatchDashboard.classList.remove('hidden');
                operatorDashboard.classList.add('hidden');
                headerTitle.innerHTML = `<span class="logo-text">TfNSW</span> Planning & Dispatch (${role.toUpperCase()})`;
                startRealtimeFleetListener(); // Start listening for live updates
            } else if (role === 'operator') {
                operatorDashboard.classList.remove('hidden');
                dispatchDashboard.classList.add('hidden');
                headerTitle.innerHTML = `<span class="logo-text">TfNSW</span> Bus Operator (UID: ${uid.substring(0,4)}...)`;
                // You would typically start a listener for only THIS bus's data here
            }
        }

        // 4. REALTIME FLEET LISTENER (Dispatch View)
        function startRealtimeFleetListener() {
            const fleetRef = database.ref('fleet_status');
            
            // Clear current static list
            fleetList.innerHTML = '';

            // Listen for any changes in the fleet_status node
            fleetRef.on('value', (snapshot) => {
                fleetList.innerHTML = ''; // Clear list before repopulating
                snapshot.forEach((busSnapshot) => {
                    const busId = busSnapshot.key;
                    const data = busSnapshot.val();

                    const statusClass = data.status;
                    const statusText = statusClass.toUpperCase().replace('-', ' ');
                    
                    const li = document.createElement('li');
                    li.innerHTML = `
                        <strong>Route: ${data.route}</strong> | Bus: ${busId} | Staff ID: ${data.assigned_staff_id || '[UNASSIGNED]'}
                        <span class="status-${statusClass}" data-status="${statusClass}">${statusText}</span>
                    `;
                    fleetList.appendChild(li);
                });
            });
        }

        // 5. LOGOUT HANDLER
        function logout() {
            auth.signOut().then(() => {
                // Sign-out successful. Reset the view.
                appHeader.classList.add('hidden');
                appContent.classList.add('hidden');
                dispatchDashboard.classList.add('hidden');
                operatorDashboard.classList.add('hidden');
                loginPage.classList.remove('hidden');
                document.getElementById('login-form').reset();
            }).catch((error) => {
                alert(`Logout error: ${error.message}`);
            });
        }

        // Note: The filterBuses function is no longer strictly needed if the list is live, 
    // Note: The filterBuses function is no longer strictly needed if the list is live, 
    // but you can keep it to filter the live data if you modify it slightly.
    // For now, remove filterBuses() to keep it simple.
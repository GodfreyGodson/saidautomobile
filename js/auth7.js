// auth.js - Updated to avoid redeclaration issues
(function() {
    // Avoid redeclaration by checking if already defined
    if (typeof window.API_BASE_URL === 'undefined') {
        window.API_BASE_URL = 'https://posapi.naleng.co.tz/public/api';
    }

    // Check if user is authenticated
    window.isAuthenticated = function() {
        const token = localStorage.getItem('auth_token');
        const user = localStorage.getItem('auth_user');
        
        return !!(token && user);
    }

    // Get current user
    window.getCurrentUser = function() {
        const userStr = localStorage.getItem('auth_user');
        if (!userStr) return null;
        
        try {
            return JSON.parse(userStr);
        } catch (error) {
            console.error('Error parsing user data:', error);
            return null;
        }
    }

    // Get user token
    window.getAuthToken = function() {
        return localStorage.getItem('auth_token');
    }

    // Get user role
    window.getUserRole = function() {
        return localStorage.getItem('auth_role');
    }

    // Get user permissions
    window.getUserPermissions = function() {
        const permissionsStr = localStorage.getItem('auth_permissions');
        if (!permissionsStr) return [];
        
        try {
            return JSON.parse(permissionsStr);
        } catch (error) {
            console.error('Error parsing permissions:', error);
            return [];
        }
    }

    // Check if user has specific permission
    window.hasPermission = function(resource, action) {
        const permissions = getUserPermissions();
        
        // If permissions array is empty, check by role
        if (!permissions || permissions.length === 0) {
            const role = getUserRole();
            // Define default permissions per role
            const rolePermissions = {
                'admin': ['users', 'products', 'sales', 'categories', 'reports', 'settings'],
                'manager': ['products', 'sales', 'categories', 'reports'],
                'cashier': ['sales'],
                'storekeeper': ['products', 'categories']
            };
            
            return rolePermissions[role]?.includes(resource) || false;
        }
        
        // Check specific permissions from backend
        return permissions[resource]?.includes(action) || false;
    }

    // Logout user
    window.logoutUser = async function() {
        const token = getAuthToken();
        
        if (token) {
            try {
                await fetch(`${API_BASE_URL}/logout`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Accept': 'application/json'
                    }
                });
            } catch (error) {
                console.error('Logout API error:', error);
            }
        }
        
        // Clear local storage
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        localStorage.removeItem('auth_role');
        localStorage.removeItem('auth_permissions');
        localStorage.removeItem('remember_me');
        
        // Redirect to login
        window.location.href = 'login.html';
    }

    // Verify token with backend
    window.verifyToken = async function() {
        const token = getAuthToken();
        
        if (!token) {
            return false;
        }
        
        try {
            const response = await fetch(`${API_BASE_URL}/user`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });
            
            return response.ok;
        } catch (error) {
            console.error('Token verification error:', error);
            return false;
        }
    }

    // Protect route - redirect if not authenticated
    window.protectRoute = async function() {
        if (!isAuthenticated()) {
            window.location.href = 'login.html';
            return false;
        }
        
        // Optional: Verify token with backend
        const isValid = await verifyToken();
        if (!isValid) {
            // Token is invalid, log out
            await logoutUser();
            return false;
        }
        
        return true;
    }

    // Update UI with user info
    window.updateUserUI = function() {
        const user = getCurrentUser();
        
        if (!user) return;
        
        // Update user name in navbar
        const userNameElements = document.querySelectorAll('.user-name');
        userNameElements.forEach(el => {
            if (el) el.textContent = user.full_name || 'User';
        });
        
        // Update user email in profile modal
        const profileEmail = document.getElementById('pEmail');
        if (profileEmail) profileEmail.textContent = user.email || '';
        
        const profileName = document.getElementById('pName');
        if (profileName) profileName.textContent = user.full_name || '';
        
        const profileRole = document.getElementById('pRole');
        if (profileRole) {
            const role = getUserRole();
            profileRole.textContent = role ? role.charAt(0).toUpperCase() + role.slice(1) : '';
        }
        
        // Update welcome message
        const welcomeElements = document.querySelectorAll('.accent');
        welcomeElements.forEach(el => {
            if (el) el.textContent = user.full_name || 'User';
        });
        
        // Show/hide elements based on permissions
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            const href = link.getAttribute('href');
            let resource = '';
            
            // Map href to resources
            if (href && href.includes('users')) resource = 'users';
            else if (href && href.includes('products')) resource = 'products';
            else if (href && href.includes('sales')) resource = 'sales';
            else if (href && href.includes('categories')) resource = 'categories';
            else if (href && href.includes('reports')) resource = 'reports';
            else if (href && href.includes('settings')) resource = 'settings';
            
            if (resource && !hasPermission(resource, 'read')) {
                link.style.display = 'none';
            }
        });
    }

    // Initialize auth - for backward compatibility
    window.initAuth = async function() {
        return await protectRoute();
    }

    // Handle auth errors
    window.handleAuthError = function(error) {
        console.error('Auth error:', error);
        localStorage.clear();
        window.location.href = 'login.html';
    }
})();
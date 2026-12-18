
const vnavaSupabase = window.supabase.createClient(
    VNAVA_SUPABASE_URL,
    VNAVA_SUPABASE_KEY
);

// Create account
async function vnavaSignup(email, password, username) {
    const { data, error } = await vnavaSupabase.auth.signUp({
        email: email,
        password: password,
        options: {
            data: {
                username: username
            }
        }
    });

    if (error) {
        throw error;
    }

    return data;
}

// Login
async function vnavaLogin(email, password) {
    const { data, error } = await vnavaSupabase.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        throw error;
    }

    return data;
}

// Logout
async function vnavaLogout() {
    const { error } = await vnavaSupabase.auth.signOut();

    if (error) {
        throw error;
    }
}

// Get current session
async function vnavaGetSession() {
    const { data, error } = await vnavaSupabase.auth.getSession();

    if (error) {
        throw error;
    }

    return data.session;
}

// Listen for authentication changes
vnavaSupabase.auth.onAuthStateChange((event, session) => {
    console.log("V NAVA Auth:", event);

    window.dispatchEvent(
        new CustomEvent("vnava-auth-change", {
            detail: {
                event: event,
                session: session
            }
        })
    );
});

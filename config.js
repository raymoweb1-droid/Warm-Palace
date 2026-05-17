const SUPABASE_URL = 'https://uzflyqizzzmjgduuuyod.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV6Zmx5cWl6enptamdkdXV1eW9kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwMjg5MDcsImV4cCI6MjA5NDYwNDkwN30.aqtkb4UPRT_BIp6t9bwagSST207LypTNYlLyfOoDLJc';

// Initialize Supabase
window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Global Toast Notification System
window.showToast = function(message, type = 'error') {
    const toast = document.createElement('div');
    const bgColor = type === 'error' ? 'bg-red-500' : 'bg-emerald-500';
    const icon = type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check';
    
    toast.className = `fixed bottom-5 left-1/2 -translate-x-1/2 ${bgColor} text-white px-6 py-3 rounded-full shadow-2xl z-50 flex items-center gap-3 font-bold text-sm transform transition-all duration-300 translate-y-20 opacity-0`;
    toast.innerHTML = `<i class="fa-solid ${icon} text-lg"></i> <span>${message}</span>`;
    
    document.body.appendChild(toast);
    
    // Animate in
    requestAnimationFrame(() => {
        toast.classList.remove('translate-y-20', 'opacity-0');
    });
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
};

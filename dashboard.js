document.addEventListener('DOMContentLoaded', () => {
    loadOrders();
    
    // تفعيل خاصية المراقبة الحية (Realtime) من Supabase
    supabaseClient
        .channel('schema-db-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
            console.log('تغيير جديد ف قاعدة البيانات!', payload);
            loadOrders(); // إعادة تحميل الجدول تلقائياً ف البلاصة فاش يدخل شي أوردر
            if(window.showToast) window.showToast("تم تحديث الطلبيات ديريكت! 🔔", "success");
        })
        .subscribe();

    // Search functionality
    document.getElementById('searchInput').addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        renderOrdersTable(searchTerm);
    });
});

let currentEditingOrderId = null;
let allOrders = []; // Store fetched orders here

async function loadOrders() {
    const tableBody = document.getElementById('ordersTableBody');
    tableBody.innerHTML = '<tr><td colspan="7" class="text-center py-8"><i class="fa-solid fa-spinner fa-spin text-pink-500 text-2xl"></i> جاري تحميل الطلبات...</td></tr>';
    
    try {
        const { data, error } = await supabaseClient
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        
        allOrders = data || [];
        renderOrdersTable();
    } catch (err) {
        console.error("Error loading orders:", err);
        tableBody.innerHTML = '<tr><td colspan="7" class="text-center py-8 text-red-500">حدث خطأ أثناء تحميل الطلبات.</td></tr>';
    }
}

function renderOrdersTable(searchTerm = '') {
    const tableBody = document.getElementById('ordersTableBody');
    const emptyState = document.getElementById('emptyState');
    
    let totalRevenue = 0;
    let newCount = 0;
    let deliveredCount = 0;
    
    // Filter and Process
    const filteredOrders = allOrders.filter(order => {
        return !searchTerm || 
               (order.id && order.id.toLowerCase().includes(searchTerm)) || 
               (order.name && order.name.toLowerCase().includes(searchTerm)) || 
               (order.phone && order.phone.includes(searchTerm)) ||
               (order.city && order.city.toLowerCase().includes(searchTerm));
    });

    // Stats calculation based on all orders (not filtered)
    allOrders.forEach(order => {
        totalRevenue += Number(order.total) || 0;
        if(order.status === 'جديد') newCount++;
        if(order.status === 'تم التوصيل') deliveredCount++;
    });

    // Update Stats UI
    document.getElementById('totalOrders').innerText = allOrders.length;
    document.getElementById('totalRevenue').innerText = totalRevenue.toLocaleString('fr-FR');
    document.getElementById('newOrders').innerText = newCount;
    document.getElementById('deliveredOrders').innerText = deliveredCount;
    
    document.getElementById('showingCount').innerText = `عرض ${filteredOrders.length} طلبات`;

    if (filteredOrders.length === 0) {
        emptyState.classList.remove('hidden');
        emptyState.classList.add('flex');
        tableBody.innerHTML = '';
    } else {
        emptyState.classList.add('hidden');
        emptyState.classList.remove('flex');
        
        tableBody.innerHTML = filteredOrders.map(order => {
            // format date
            const d = new Date(order.created_at);
            const dateStr = d.toLocaleDateString('fr-FR');
            
            return `
            <tr class="hover:bg-pink-50/30 transition-colors border-b border-gray-50 last:border-0 group cursor-pointer" onclick="viewOrder('${order.id}')">
                <td class="py-4 px-6">
                    <span class="font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded text-xs" title="${order.id}">${order.id.split('-')[0]}...</span>
                </td>
                <td class="py-4 px-6">
                    <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center font-bold text-sm">
                            ${order.name ? order.name.charAt(0) : '?'}
                        </div>
                        <div>
                            <p class="font-bold text-slate-800">${order.name}</p>
                            <p class="text-xs text-slate-500 font-mono" dir="ltr">${order.phone}</p>
                        </div>
                    </div>
                </td>
                <td class="py-4 px-6">
                    <div class="flex items-center gap-2 text-slate-600">
                        <i class="fa-solid fa-location-dot text-gray-400"></i>
                        <span class="font-semibold">${order.city}</span>
                    </div>
                </td>
                <td class="py-4 px-6 text-slate-500 text-sm">
                    ${dateStr}
                </td>
                <td class="py-4 px-6 font-black text-slate-800">
                    ${order.total} درهم
                </td>
                <td class="py-4 px-6">
                    ${getStatusBadge(order.status)}
                </td>
                <td class="py-4 px-6 text-center">
                    <div class="flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onclick="event.stopPropagation(); viewOrder('${order.id}')" class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-colors flex items-center justify-center" title="عرض التفاصيل">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button onclick="event.stopPropagation(); deleteOrder('${order.id}')" class="w-8 h-8 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center" title="حذف الطلب">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `}).join('');
    }
}

function getStatusBadge(status) {
    switch(status) {
        case 'جديد':
            return '<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200"><span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span> جديد</span>';
        case 'قيد المعالجة':
            return '<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700 border border-blue-200"><i class="fa-solid fa-spinner fa-spin text-[10px]"></i> قيد المعالجة</span>';
        case 'تم التوصيل':
            return '<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200"><i class="fa-solid fa-check text-[10px]"></i> مكتمل</span>';
        case 'ملغى':
            return '<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200"><i class="fa-solid fa-xmark text-[10px]"></i> ملغى</span>';
        default:
            return `<span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700 border border-gray-200">${status || 'غير معروف'}</span>`;
    }
}

function viewOrder(orderId) {
    const order = allOrders.find(o => o.id === orderId);
    if (!order) return;
    
    currentEditingOrderId = orderId;
    
    const d = new Date(order.created_at);
    
    document.getElementById('modalOrderId').innerText = `طلب #${order.id.split('-')[0]}`;
    
    const content = `
        <div class="grid grid-cols-2 gap-4">
            <div class="col-span-2 sm:col-span-1 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                <p class="text-xs text-gray-400 font-semibold mb-1">العميل</p>
                <p class="font-bold text-slate-800 flex items-center gap-2"><i class="fa-solid fa-user text-pink-500"></i> ${order.name}</p>
            </div>
            <div class="col-span-2 sm:col-span-1 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                <p class="text-xs text-gray-400 font-semibold mb-1">الهاتف</p>
                <p class="font-bold text-slate-800 flex items-center gap-2" dir="ltr"><i class="fa-solid fa-phone text-pink-500"></i> ${order.phone}</p>
            </div>
            <div class="col-span-2 sm:col-span-1 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                <p class="text-xs text-gray-400 font-semibold mb-1">المدينة</p>
                <p class="font-bold text-slate-800 flex items-center gap-2"><i class="fa-solid fa-city text-pink-500"></i> ${order.city}</p>
            </div>
            <div class="col-span-2 sm:col-span-1 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                <p class="text-xs text-gray-400 font-semibold mb-1">التاريخ</p>
                <p class="font-bold text-slate-800 flex items-center gap-2"><i class="fa-regular fa-calendar text-pink-500"></i> ${d.toLocaleString('fr-FR')}</p>
            </div>
            <div class="col-span-2 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                <p class="text-xs text-gray-400 font-semibold mb-1">العنوان الكامل</p>
                <p class="font-bold text-slate-800 flex items-start gap-2"><i class="fa-solid fa-map-location-dot text-pink-500 mt-1"></i> ${order.address}</p>
            </div>
            <div class="col-span-2 bg-pink-50 p-4 rounded-xl border border-pink-100 flex justify-between items-center">
                <div>
                    <p class="text-xs text-pink-600/70 font-semibold mb-1">المنتج</p>
                    <p class="font-bold text-pink-900">${order.offer}</p>
                </div>
                <div class="text-left">
                    <p class="text-xs text-pink-600/70 font-semibold mb-1">المبلغ الإجمالي</p>
                    <p class="text-xl font-black text-pink-600">${order.total} درهم</p>
                </div>
            </div>
            
            <div class="col-span-2 mt-2">
                <label class="block text-sm font-bold text-slate-700 mb-2">تحديث حالة الطلب</label>
                <select id="statusSelect" class="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 bg-white font-semibold text-slate-700">
                    <option value="جديد" ${order.status === 'جديد' ? 'selected' : ''}>جديد</option>
                    <option value="قيد المعالجة" ${order.status === 'قيد المعالجة' ? 'selected' : ''}>قيد المعالجة</option>
                    <option value="تم التوصيل" ${order.status === 'تم التوصيل' ? 'selected' : ''}>تم التوصيل</option>
                    <option value="ملغى" ${order.status === 'ملغى' ? 'selected' : ''}>ملغى</option>
                </select>
            </div>
        </div>
    `;
    
    document.getElementById('modalContent').innerHTML = content;
    document.getElementById('orderModal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('orderModal').classList.add('hidden');
    currentEditingOrderId = null;
}

async function updateOrderStatus() {
    if (!currentEditingOrderId) return;
    
    const newStatus = document.getElementById('statusSelect').value;
    
    try {
        const { error } = await supabaseClient
            .from('orders')
            .update({ status: newStatus })
            .eq('id', currentEditingOrderId);
            
        if (error) throw error;
        
        closeModal();
        loadOrders(); // reload
    } catch (err) {
        console.error("Error updating status:", err);
        showToast('حدث خطأ أثناء تحديث حالة الطلب.', 'error');
    }
}

async function deleteOrder(orderId) {
    try {
        const { error } = await supabaseClient
            .from('orders')
            .delete()
            .eq('id', orderId);
            
        if (error) throw error;
        loadOrders(); // reload
    } catch (err) {
        console.error("Error deleting order:", err);
    }
}

async function clearOrders() {
    try {
        const { error } = await supabaseClient
            .from('orders')
            .delete()
            .neq('status', 'ignore_me_pls_im_just_a_placeholder_string'); // delete all
            
        if (error) throw error;
        loadOrders();
    } catch (err) {
        console.error("Error clearing orders:", err);
    }
}

// Close modal when clicking outside
document.getElementById('orderModal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeModal();
    }
});

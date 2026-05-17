document.getElementById('codForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const fullname = document.getElementById('fullname').value;
    const phone = document.getElementById('phone').value;
    const city = document.getElementById('city').value;
    const address = document.getElementById('address').value;

    const orderData = {
        name: fullname,
        phone: phone,
        city: city,
        address: address,
        offer: "قطعة واحدة",
        total: 199,
        status: 'جديد'
    };

    console.log("Order Sending:", orderData);

    const submitBtn = document.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerText;
    submitBtn.innerText = "جاري الإرسال...";
    submitBtn.disabled = true;

    try {
        const { data, error } = await supabaseClient
            .from('orders')
            .insert([orderData]);

        window.location.href = 'thankyou.html';
    } catch (err) {
        console.error("Error submitting order:", err);
        showToast("عذراً، حدث خطأ أثناء إرسال الطلب:\n" + (err.message || JSON.stringify(err)), "error");
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});
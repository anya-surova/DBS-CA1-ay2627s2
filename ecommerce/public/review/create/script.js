document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;

    const productSelect = document.getElementById("productId");
    const reviewForm = document.getElementById("reviewForm");
    const message = document.getElementById("message");
    const submitButton = reviewForm.querySelector("button");

    // Retrieve products from the database
    try {
        const response = await fetch("/api/product/retrieve/all", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (response.status === 401 || response.status === 403) {
            window.location.href = "/auth/login";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to retrieve products.");
        }

        const data = await response.json();

        data.products.forEach(product => {
            const option = document.createElement("option");

            option.value = product.id;
            option.textContent = product.name;

            productSelect.appendChild(option);
        });

        // Automatically select product from the Products page
        const selectedProductId =
            localStorage.getItem("selectedProductId");

        if (selectedProductId) {
            productSelect.value = selectedProductId;
            localStorage.removeItem("selectedProductId");
        }

    } catch (error) {
        message.textContent = "Unable to load products.";
        message.className = "error";
        submitButton.disabled = true;
        return;
    }

    // Submit a new review
    reviewForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const productId = Number(productSelect.value);
        const rating = Number(document.getElementById("rating").value);
        const reviewText = document.getElementById("reviewText").value;

        submitButton.disabled = true;
        message.textContent = "";

        try {
            const response = await fetch("/api/review", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    productId,
                    rating,
                    reviewText
                })
            });

            if (response.status === 401 || response.status === 403) {
                window.location.href = "/auth/login";
                return;
            }

            const data = await response.json();

            if (!response.ok) {
                message.textContent = data.error || "Unable to create review.";
                message.className = "error";
                submitButton.disabled = false;
                return;
            }

            message.textContent = data.message;
            message.className = "success";

            setTimeout(() => {
                window.location.href = "/review/retrieve/all/";
            }, 2000);

        } catch (error) {
            message.textContent = "Unable to connect to the server.";
            message.className = "error";
            submitButton.disabled = false;
        }
    });
});

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("selectedProductId");
    window.location.href = "/auth/login";
}
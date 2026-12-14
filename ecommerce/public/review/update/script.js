document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;

    // Retrieve review ID from URL
    const params = new URLSearchParams(window.location.search);
    const reviewId = Number(params.get("reviewId"));

    const form = document.getElementById("updateForm");
    const productId = document.getElementById("productId");
    const rating = document.getElementById("rating");
    const reviewText = document.getElementById("reviewText");
    const message = document.getElementById("message");
    const submitButton = form.querySelector("button");

    if (!Number.isInteger(reviewId) || reviewId <= 0) {
        message.textContent = "Invalid review ID.";
        message.className = "error";
        return;
    }

    // Retrieve the member's existing reviews
    try {
        const response = await fetch("/api/review", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (response.status === 401 || response.status === 403) {
            window.location.href = "/auth/login";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to retrieve reviews.");
        }

        const data = await response.json();

        // Find the selected review
        const review = data.reviews.find(
            review => review.id === reviewId
        );

        if (!review) {
            message.textContent = "Review not found for this member.";
            message.className = "error";
            return;
        }

        // Populate form with existing review details
        productId.value = review.productId;
        rating.value = review.rating;
        reviewText.value = review.reviewText;

        submitButton.disabled = false;

    } catch (error) {
        message.textContent = "Unable to load review.";
        message.className = "error";
        return;
    }

    // Update the review
    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        submitButton.disabled = true;
        message.textContent = "";

        try {
            const response = await fetch(`/api/review/${reviewId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    rating: Number(rating.value),
                    reviewText: reviewText.value
                })
            });

            if (response.status === 401 || response.status === 403) {
                window.location.href = "/auth/login";
                return;
            }

            const data = await response.json();

            if (!response.ok) {
                message.textContent = data.error || "Unable to update review.";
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
document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;

    const params = new URLSearchParams(window.location.search);
    const reviewId = Number(params.get("reviewId"));

    const message = document.getElementById("message");
    const deleteButton = document.getElementById("confirmDelete");

    if (!Number.isInteger(reviewId) || reviewId <= 0) {
        message.textContent = "Invalid review ID.";
        message.className = "error";
        return;
    }

    // Retrieve the selected review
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

        const review = data.reviews.find(
            review => review.id === reviewId
        );

        if (!review) {
            message.textContent = "Review not found for this member.";
            message.className = "error";
            return;
        }

        // Display existing review details
        document.getElementById("productId").textContent =
            `Product ${review.productId}`;

        document.getElementById("rating").textContent =
            `Rating: ${review.rating}/5`;

        document.getElementById("reviewText").textContent =
            review.reviewText;

        const timestamp = review.updatedAt || review.createdAt;
        const label = review.updatedAt ? "Updated" : "Posted";

        document.getElementById("reviewDate").textContent =
            `${label}: ${new Date(timestamp).toLocaleDateString("en-SG")}`;

        deleteButton.disabled = false;

    } catch (error) {
        message.textContent = "Unable to load review.";
        message.className = "error";
        return;
    }

    // Delete the review
    deleteButton.addEventListener("click", async () => {
        deleteButton.disabled = true;

        try {
            const response = await fetch(`/api/review/${reviewId}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (response.status === 401 || response.status === 403) {
                window.location.href = "/auth/login";
                return;
            }

            const data = await response.json();

            if (!response.ok) {
                message.textContent = data.error || "Unable to delete review.";
                message.className = "error";
                deleteButton.disabled = false;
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
            deleteButton.disabled = false;
        }
    });
});

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("selectedProductId");
    window.location.href = "/auth/login";
}
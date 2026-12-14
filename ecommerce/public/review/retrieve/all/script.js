document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;

    const status = document.getElementById("reviewStatus");
    const list = document.getElementById("reviewList");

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

        const { reviews } = await response.json();

        // Handle members with no reviews
        if (reviews.length === 0) {
            status.textContent =
                "You haven't written any reviews yet.";

            status.className = "empty-reviews";
            return;
        }

        status.textContent =
            `${reviews.length} review${reviews.length === 1 ? "" : "s"}`;

        status.className = "review-count";

        for (const review of reviews) {

            // Create review card
            const item = document.createElement("li");
            item.className = "my-review-card";

            // Product name
            const heading = document.createElement("h2");

            heading.textContent =
                review.productName || `Product ${review.productId}`;

            // Star rating
            const rating = document.createElement("div");
            rating.className = "review-stars";

            rating.textContent =
                "★".repeat(review.rating) +
                "☆".repeat(5 - review.rating) +
                ` (${review.rating}/5)`;

            // Review text
            const text = document.createElement("p");
            text.className = "my-review-text";
            text.textContent = review.reviewText;

            // Review date
            const date = document.createElement("small");
            date.className = "my-review-date";

            const timestamp = review.updatedAt || review.createdAt;
            const label = review.updatedAt ? "Updated" : "Posted";

            date.textContent =
                `${label}: ${new Date(timestamp).toLocaleDateString("en-SG")}`;

            // Update button
            const updateButton = document.createElement("button");
            updateButton.textContent = "Update";
            updateButton.className = "update-button";

            updateButton.addEventListener("click", () => {
                window.location.href =
                    `/review/update/?reviewId=${review.id}`;
            });

            // Delete button
            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.className = "delete-button";

            deleteButton.addEventListener("click", () => {
                window.location.href =
                    `/review/delete/?reviewId=${review.id}`;
            });

            // Group buttons
            const actions = document.createElement("div");
            actions.className = "review-actions";

            actions.append(updateButton, deleteButton);

            // Append all elements to review card
            item.append(heading, rating, text, date, actions);
            list.appendChild(item);
        }

    } catch (error) {
        console.error(error);

        status.textContent =
            "Unable to load your reviews. Please try again.";

        status.className = "error";
    }
});

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("selectedProductId");

    window.location.href = "/auth/login";
}
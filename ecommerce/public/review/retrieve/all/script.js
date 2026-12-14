// TODO: Implement the necessary code to retrieve and
// display all reviews for a product, along with their comments.
async function loadReviews() {
    const token = localStorage.getItem("token");

    if (!token) {
        window.location.replace("/auth/login");
        return;
    }

    const username = localStorage.getItem("username") || "Member";
    document.getElementById("navUsername").textContent = `Signed in as ${username}`;

    const status = document.getElementById("reviewStatus");
    const list = document.getElementById("reviewList");

    try {
        const response = await fetch("/api/review", {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (response.status === 401 || response.status === 403) {
            window.location.replace("/auth/login");
            return;
        }

        if (!response.ok) {
            throw new Error(`Review request failed (${response.status})`);
        }

        const { reviews } = await response.json();

        for (const review of reviews) {
            const item = document.createElement("li");
            const heading = document.createElement("h2");
            const text = document.createElement("p");
            const date = document.createElement("small");

            heading.textContent = `Product ${review.productId} · ${review.rating}/5`;
            text.textContent = review.reviewText;

            const timestamp = review.updatedAt || review.createdAt;
            const label = review.updatedAt ? "Updated" : "Posted";
            date.textContent = `${label} ${new Date(timestamp).toLocaleDateString("en-SG")}`;

            // Create Update button
            const updateButton = document.createElement("button");
            updateButton.textContent = "Update";
            updateButton.className = "update-button";

            updateButton.addEventListener("click", () => {
                window.location.href = `/review/update/?reviewId=${review.id}`;
            });

            // Create Delete button
            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.className = "delete-button";

            deleteButton.addEventListener("click", () => {
                window.location.href = `/review/delete/?reviewId=${review.id}`;
            });

            // Group action buttons together
            const actions = document.createElement("div");
            actions.className = "review-actions";

            actions.append(updateButton, deleteButton);

            item.append(heading, text, date, actions);
            list.appendChild(item);
        }

        status.textContent = reviews.length === 0 ? "You haven’t written any reviews yet." : "";
    } catch (error) {
        console.error("Unable to load reviews:", error);
        status.textContent = "Unable to load your reviews. Please refresh to try again.";
    }
}

loadReviews();
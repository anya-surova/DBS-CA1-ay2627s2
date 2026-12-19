let allProducts = [];

document.addEventListener("DOMContentLoaded", () => {
  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;

  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }
  loadProducts();
});

// =============================================================
// TODO: Implement this function to create a comment
// This function should:
// 1. Read the review ID and comment text from the form
// 2. Send a POST request to /api/comment/create
// 3. Display a success or error message
// =============================================================
function createComment(reviewId) {
  // TODO: Students to implement this function
}

// =============================================================
// TODO: Implement this function to delete a comment
// This function should:
// 1. Read the comment ID from the form
// 2. Send a DELETE request to /api/comment/delete
// 3. Display a success or error message
// =============================================================
function deleteComment(commentId) {
  // TODO: Students to implement this function
}

async function loadProducts() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch("/api/product/retrieve/all", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      allProducts = data.products;
      renderProducts(allProducts);
    } else {
      showError(data.message);
    }
  } catch (err) {
    showError("Failed to load products. Please try again.");
  }
}

function renderProducts(products) {
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");

  countEl.textContent = `Showing ${products.length} product${products.length !== 1 ? "s" : ""}`;

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>No products found</h3>
        <p>Try adjusting your search or filter.</p>
      </div>`;
    return;
  }

  grid.innerHTML = products.map((p) => {
    const stockClass = p.stockQuantity === 0 ? "out" : p.stockQuantity < 20 ? "low" : "";
    const stockLabel = p.stockQuantity === 0 ? "Out of Stock" : `${p.stockQuantity} in stock`;
    return `
      <div class="product-card">
        <div class="product-image-wrapper">
          <div class="product-image-placeholder">🍶</div>
          <span class="product-type-badge">${p.productType || "Bottle"}</span>
        </div>
        <div class="product-body">
          <div class="product-name">${p.name}</div>
          <div class="product-description">${p.description || "No description available."}</div>
          <div class="product-country">🌏 Made in ${p.country || "N/A"}</div>
          <div class="product-meta">
            <span class="product-price">S$${parseFloat(p.unitPrice).toFixed(2)}</span>
            <span class="product-stock ${stockClass}">${stockLabel}</span>
          </div>
          ${p.myReviewId ? `<button class="btn-review" onclick="window.location.href='/review/update/?reviewId=${p.myReviewId}'">
            ✏️ Edit My Review
          </button>` : p.canReview ? `<button class="btn-review" onclick="goToReview(${p.id}, '${encodeURIComponent(p.name)}')">
            ✍️ Write a Review
          </button>` : ''}
          <button class="btn-view-reviews" onclick="viewReviews(${p.id})">
            📝 View Reviews
          </button>
        </div>
      </div>`;
  }).join("");
}

function filterProducts() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const sort = document.getElementById("sortFilter").value;

  let filtered = allProducts.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search) ||
      (p.description && p.description.toLowerCase().includes(search));
    const matchCategory = !category || p.productType === category;
    return matchSearch && matchCategory;
  });

  if (sort === "price-asc") filtered.sort((a, b) => a.unitPrice - b.unitPrice);
  else if (sort === "price-desc") filtered.sort((a, b) => b.unitPrice - a.unitPrice);
  else if (sort === "name-asc") filtered.sort((a, b) => a.name.localeCompare(b.name));

  renderProducts(filtered);
}

function goToReview(productId, productName) {
  localStorage.setItem("selectedProductId", productId);
  localStorage.setItem("selectedProductName", decodeURIComponent(productName));
  window.location.href = "/review/create";
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}

function showError(msg) {
  const el = document.getElementById("message");
  el.textContent = msg;
  el.className = "message error";
}


// Retrieve reviews for a selected product
async function viewReviews(productId) {
  const token = localStorage.getItem("token");

  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  const dialog = document.getElementById("reviewsDialog");
  const container = document.getElementById("reviewsContainer");
  const title = document.getElementById("reviewsProductName");

  title.textContent = "Product Reviews";
  container.textContent = "Loading reviews...";

  dialog.dataset.productId = productId;
  dialog.showModal();

  try {
    const response = await fetch(
      `/api/product/retrieve/${productId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (response.status === 401 || response.status === 403) {
      window.location.href = "/auth/login";
      return;
    }

    if (!response.ok) {
      throw new Error("Unable to retrieve reviews.");
    }

    const data = await response.json();

    if (dialog.dataset.productId !== String(productId)) {
      return;
    }

    title.textContent = data.product.name;
    container.replaceChildren();

    // Handle products without reviews
    if (data.reviews.length === 0) {
      container.textContent =
        "There are no reviews for this product yet.";
      return;
    }

    // Display each review
    for (const review of data.reviews) {

      const card = document.createElement("article");
      card.className = "product-review-card";

      const username = document.createElement("h3");
      username.textContent = review.memberUsername;

      const rating = document.createElement("div");
      rating.className = "product-review-stars";

      rating.textContent =
        "★".repeat(review.rating) +
        "☆".repeat(5 - review.rating) +
        ` (${review.rating}/5)`;

      const text = document.createElement("p");
      text.textContent = review.reviewText;

      const date = document.createElement("small");

      const timestamp =
        review.updatedAt || review.createdAt;

      const label = review.updatedAt ? "Updated" : "Posted";

      date.textContent =
        `${label}: ${new Date(timestamp).toLocaleDateString("en-SG")}`;

      // Create comments section
      const commentsSection = document.createElement("div");
      commentsSection.className = "comments-section";

      const commentsTitle = document.createElement("h4");
      commentsTitle.textContent = "Comments";

      const commentsList = document.createElement("div");
      commentsList.className = "comments-list";

      commentsSection.append(commentsTitle, commentsList);

      card.append(
        username,
        rating,
        text,
        date,
        commentsSection
      );

      container.appendChild(card);

      // Retrieve comments for this review
      loadComments(review.id, commentsList, review.memberId);
    }

  } catch (error) {
    console.error(error);

    if (dialog.dataset.productId === String(productId)) {
      container.textContent = "Unable to load reviews.";
    }
  }
}

// Close product reviews popup
function closeReviews() {
  document.getElementById("reviewsDialog").close();
}

// Retrieve and display nested comments
// Retrieve and display nested comments
async function loadComments(reviewId, container, reviewAuthorId) {

  const token = localStorage.getItem("token");

  container.textContent = "Loading comments...";

  try {
    const response = await fetch(
      `/api/comment/review/${reviewId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (response.status === 401 || response.status === 403) {
      window.location.href = "/auth/login";
      return;
    }

    if (!response.ok) {
      throw new Error("Unable to retrieve comments.");
    }

    const data = await response.json();
    const currentMemberId = data.currentMemberId;

    container.replaceChildren();

    // Only other members can create top-level comments
    if (currentMemberId !== reviewAuthorId) {

      const addForm = createCommentForm(
        reviewId,
        null,
        container,
        reviewAuthorId
      );

      container.appendChild(addForm);
    }

    // Handle reviews without comments
    if (data.comments.length === 0) {
      const emptyMessage = document.createElement("p");
      emptyMessage.textContent = "No comments yet.";
      container.appendChild(emptyMessage);
      return;
    }

    for (const comment of data.comments) {

      const commentCard = document.createElement("div");
      commentCard.className = "comment-card";

      // Indent nested replies
      commentCard.style.marginLeft =
        `${Math.min(comment.depth, 5) * 20}px`;

      const username = document.createElement("strong");

      username.textContent = comment.isDeleted
        ? "Deleted comment"
        : comment.username;

      const text = document.createElement("p");
      text.textContent = comment.commentText;

      const date = document.createElement("small");

      date.textContent = new Date(
        comment.createdAt
      ).toLocaleString("en-SG");

      commentCard.append(username, text, date);

      // Handle deleted comments
      if (comment.isDeleted) {
        commentCard.classList.add("deleted-comment");
        container.appendChild(commentCard);
        continue;
      }

      const actions = document.createElement("div");
      actions.className = "comment-actions";

      // Review authors can only reply to other members
      const canReply =
        currentMemberId !== reviewAuthorId ||
        currentMemberId !== comment.memberId;

      if (canReply) {

        const replyButton = document.createElement("button");

        replyButton.type = "button";
        replyButton.textContent = "Reply";
        replyButton.className = "reply-button";

        replyButton.addEventListener("click", () => {

          const existingForm =
            commentCard.querySelector(".comment-form");

          if (existingForm) {
            existingForm.remove();
            return;
          }

          const replyForm = createCommentForm(
            reviewId,
            comment.commentId,
            container,
            reviewAuthorId
          );

          commentCard.appendChild(replyForm);
          replyForm.querySelector("textarea").focus();
        });

        actions.appendChild(replyButton);
      }

      // Only show Delete to the comment owner
      if (currentMemberId === comment.memberId) {

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "comment-delete-button";

        deleteButton.addEventListener("click", async () => {
          deleteButton.disabled = true;

          try {
            await deleteComment(
              comment.commentId,
              reviewId,
              container,
              reviewAuthorId
            );
          } finally {
            deleteButton.disabled = false;
          }
        });

        actions.appendChild(deleteButton);
      }

      commentCard.appendChild(actions);
      container.appendChild(commentCard);
    }

  } catch (error) {
    console.error(error);
    container.textContent = "Unable to load comments.";
  }
}


// Create a reusable comment or reply form
function createCommentForm(
  reviewId,
  parentCommentId,
  container,
  reviewAuthorId
) {
  const form = document.createElement("form");
  form.className = "comment-form";

  const textarea = document.createElement("textarea");

  textarea.placeholder = parentCommentId
    ? "Write a reply..."
    : "Write a comment...";

  textarea.setAttribute("aria-label", textarea.placeholder);
  textarea.rows = 3;
  textarea.required = true;

  const submitButton = document.createElement("button");

  submitButton.type = "submit";
  submitButton.className = "submit-comment-button";

  submitButton.textContent = parentCommentId
    ? "Submit Reply"
    : "Add Comment";

  const message = document.createElement("p");
  message.className = "comment-message";
  message.setAttribute("role", "status");

  form.append(textarea, submitButton, message);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const token = localStorage.getItem("token");

    submitButton.disabled = true;
    message.textContent = "";

    try {
      const response = await fetch("/api/comment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          reviewId: reviewId,
          commentText: textarea.value,
          parentCommentId: parentCommentId
        })
      });

      if (response.status === 401 || response.status === 403) {
        window.location.href = "/auth/login";
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        message.textContent =
          data.error || "Unable to create comment.";

        submitButton.disabled = false;
        return;
      }

      // Refresh comments after successful submission
      await loadComments(
        reviewId,
        container,
        reviewAuthorId
      );

    } catch (error) {
      console.error(error);

      message.textContent =
        "Unable to connect to the server.";

      submitButton.disabled = false;
    }
  });

  return form;
}


// Delete a member's own comment
async function deleteComment(
  commentId,
  reviewId,
  container,
  reviewAuthorId
) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this comment?"
  );

  if (!confirmed) {
    return;
  }

  const token = localStorage.getItem("token");

  try {
    const response = await fetch(
      `/api/comment/${commentId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (response.status === 401 || response.status === 403) {
      window.location.href = "/auth/login";
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      alert(data.error || "Unable to delete comment.");
      return;
    }

    // Refresh comments after deletion
    await loadComments(
      reviewId,
      container,
      reviewAuthorId
    );

  } catch (error) {
    console.error(error);
    alert("Unable to connect to the server.");
  }
}
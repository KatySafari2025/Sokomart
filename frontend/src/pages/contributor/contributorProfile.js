import { API_BASE_URL, apiFetch } from "../api";

let profileRequest = null;

// Shared/cached profile lookup so the sidebar and topbar do not each
// fire their own request for the contributor's name.
export const loadContributorName = () => {
  if (!profileRequest) {
    profileRequest = apiFetch(`${API_BASE_URL}/api/accounts/profile/`)
      .then((response) => (response.ok ? response.json() : null))
      .then((profile) =>
        profile ? profile.full_name || profile.username || "" : ""
      )
      .catch(() => "");
  }

  return profileRequest;
};

// Called after a profile update so the next mount picks up the new name.
export const invalidateContributorName = () => {
  profileRequest = null;
};

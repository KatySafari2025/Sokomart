import { useEffect, useState } from "react";
import { loadContributorName } from "./contributorProfile";

// Returns the name a page already knows, or the signed-in user's name.
const useContributorName = (providedName = "") => {
  const [loadedName, setLoadedName] = useState("");

  useEffect(() => {
    if (providedName) return undefined;

    let cancelled = false;

    loadContributorName().then((name) => {
      if (!cancelled && name) setLoadedName(name);
    });

    return () => {
      cancelled = true;
    };
  }, [providedName]);

  return providedName || loadedName;
};

export default useContributorName;

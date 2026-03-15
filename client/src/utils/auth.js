export function getStoredUser() {
  const storedUser = localStorage.getItem("user");

  if (!storedUser) {
    return null;
  }

  try {
    const parsedUser = JSON.parse(storedUser);
    if (!parsedUser || typeof parsedUser !== "object") {
      localStorage.removeItem("user");
      return null;
    }

    return parsedUser;
  } catch (error) {
    localStorage.removeItem("user");
    return null;
  }
}

import { getUsers } from "@src/services/user.service";
import useStore from "@src/store/store";
import type { IContact, IUserListItem } from "@src/types";
import { formatApiError } from "@src/utils/formatter";
import { ref } from "vue";

const AVATAR_BASE_URL = "https://ui-avatars.com/api/?background=4f46e5&color=fff&name=";
const CONTACT_PAGE_SIZE = 20;

const isLoading = ref(false);
const isLoadingMore = ref(false);
const errorMessage = ref("");
const currentPage = ref(0);
const hasNextPage = ref(true);

const toContact = (user: IUserListItem): IContact => {
  const emailName = user.email.split("@")[0] || "User";

  return {
    id: user.id,
    firstName: emailName,
    lastName: "",
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    avatar: `${AVATAR_BASE_URL}${encodeURIComponent(user.email)}`,
    lastSeen: new Date(),
  };
};

export const useContacts = () => {
  const store = useStore();

  const appendContacts = (users: IUserListItem[]) => {
    if (!store.user) {
      return;
    }

    const incomingContacts = users.map(toContact);
    const contactMap = new Map(
      store.user.contacts.map((contact) => [String(contact.id), contact]),
    );

    incomingContacts.forEach((contact) => {
      contactMap.set(String(contact.id), contact);
    });

    store.user.contacts = Array.from(contactMap.values());
  };

  const fetchPage = async (page: number) => {
    const response = await getUsers({
      order: "ASC",
      page,
      take: CONTACT_PAGE_SIZE,
    });

    appendContacts(response.data);
    currentPage.value = response.meta.page;
    hasNextPage.value = response.meta.hasNextPage;
  };

  const fetchContacts = async () => {
    if (!store.user || isLoading.value) {
      return [];
    }

    isLoading.value = true;
    errorMessage.value = "";
    currentPage.value = 0;
    hasNextPage.value = true;

    try {
      store.user.contacts = [];
      await fetchPage(1);
      return store.user.contacts;
    } catch (error) {
      errorMessage.value = formatApiError(error, "Unable to load contacts.");
      return [];
    } finally {
      isLoading.value = false;
    }
  };

  const loadMoreContacts = async () => {
    if (!store.user || isLoading.value || isLoadingMore.value || !hasNextPage.value) {
      return [];
    }

    isLoadingMore.value = true;
    errorMessage.value = "";

    try {
      const nextPage = currentPage.value + 1;
      await fetchPage(nextPage);

      return store.user.contacts;
    } catch (error) {
      errorMessage.value = formatApiError(error, "Unable to load more contacts.");
      return store.user?.contacts || [];
    } finally {
      isLoadingMore.value = false;
    }
  };

  return {
    isLoading,
    isLoadingMore,
    errorMessage,
    hasNextPage,
    fetchContacts,
    loadMoreContacts,
  };
};

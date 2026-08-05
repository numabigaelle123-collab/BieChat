const DATABASE_NAME = "biechat_database";
const DATABASE_VERSION = 1;
const ATTACHMENTS_STORE = "attachments";

export type StoredAttachment = {
  id: string;
  name: string;
 type: "image" | "pdf" | "docx";
  data: string;
  createdAt: number;
};

const openDatabase = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (
      typeof window === "undefined" ||
      !window.indexedDB
    ) {
      reject(
        new Error(
          "IndexedDB is not available in this environment."
        )
      );
      return;
    }

    const request = window.indexedDB.open(
      DATABASE_NAME,
      DATABASE_VERSION
    );

    request.onupgradeneeded = () => {
      const database = request.result;

      if (
        !database.objectStoreNames.contains(
          ATTACHMENTS_STORE
        )
      ) {
        database.createObjectStore(
          ATTACHMENTS_STORE,
          {
            keyPath: "id",
          }
        );
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(
        request.error ||
          new Error(
            "BieChat could not open attachment storage."
          )
      );
    };
  });
};

export async function saveAttachment(
  attachment: Omit<StoredAttachment, "id" | "createdAt">
): Promise<string> {
  const database = await openDatabase();

  const id = `attachment-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;

  const storedAttachment: StoredAttachment = {
    id,
    name: attachment.name,
    type: attachment.type,
    data: attachment.data,
    createdAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      ATTACHMENTS_STORE,
      "readwrite"
    );

    const store = transaction.objectStore(
      ATTACHMENTS_STORE
    );

    store.put(storedAttachment);

    transaction.oncomplete = () => {
      database.close();
      resolve(id);
    };

    transaction.onerror = () => {
      database.close();

      reject(
        transaction.error ||
          new Error(
            "BieChat could not save the attachment."
          )
      );
    };
  });
}

export async function loadAttachment(
  attachmentId: string
): Promise<StoredAttachment | null> {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      ATTACHMENTS_STORE,
      "readonly"
    );

    const store = transaction.objectStore(
      ATTACHMENTS_STORE
    );

    const request = store.get(attachmentId);

    request.onsuccess = () => {
      database.close();

      resolve(
        (request.result as StoredAttachment | undefined) ??
          null
      );
    };

    request.onerror = () => {
      database.close();

      reject(
        request.error ||
          new Error(
            "BieChat could not load the attachment."
          )
      );
    };
  });
}

export async function deleteAttachment(
  attachmentId: string
): Promise<void> {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      ATTACHMENTS_STORE,
      "readwrite"
    );

    transaction
      .objectStore(ATTACHMENTS_STORE)
      .delete(attachmentId);

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();

      reject(
        transaction.error ||
          new Error(
            "BieChat could not delete the attachment."
          )
      );
    };
  });
}

export async function clearAllAttachments(): Promise<void> {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      ATTACHMENTS_STORE,
      "readwrite"
    );

    transaction
      .objectStore(ATTACHMENTS_STORE)
      .clear();

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();

      reject(
        transaction.error ||
          new Error(
            "BieChat could not clear attachment storage."
          )
      );
    };
  });
}
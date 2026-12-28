import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * Notification Component
 *
 * Displays status change notifications in a toast-like component
 */
const Notification = ({
  message,
  type = "info",
  duration = 5000,
  onDismiss,
  icon,
}) => {
  // onDismiss changes on every provider render; a ref keeps that from restarting the timer
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  });

  const handleDismiss = useCallback(() => onDismissRef.current?.(), []);

  useEffect(() => {
    if (!duration) return;

    const timer = setTimeout(() => {
      handleDismiss();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, handleDismiss]);

  // Set notification styling based on type
  const getTypeStyles = () => {
    switch (type) {
      case "success":
        return {
          bg: "bg-white dark:bg-slate-900",
          iconBg: "bg-emerald-100 dark:bg-emerald-900",
        };
      case "error":
        return {
          bg: "bg-white dark:bg-slate-900",
          iconBg: "bg-red-100 dark:bg-red-900",
        };
      case "warning":
        return {
          bg: "bg-white dark:bg-slate-900",
          iconBg: "bg-amber-100 dark:bg-amber-900",
        };
      case "info":
      default:
        return {
          bg: "bg-white dark:bg-slate-900",
          iconBg: "bg-indigo-100 dark:bg-indigo-900",
        };
    }
  };

  const typeStyles = getTypeStyles();

  return (
    <motion.div
      className="w-full max-w-md"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{
        type: "spring",
        stiffness: 500,
        damping: 30,
      }}
    >
      <motion.div
        className={`${typeStyles.bg} rounded-2xl shadow-card-hover p-4 flex items-center`}
        role="alert"
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.02 }}
        layout
      >
        {icon && (
          <motion.div
            className={`flex-shrink-0 ${typeStyles.iconBg} p-2 rounded-full mr-3`}
            initial={{ rotate: -10, scale: 0.9 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            {icon}
          </motion.div>
        )}
        <motion.div
          className="flex-1"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <p className={`text-sm font-medium text-[var(--text)]`}>{message}</p>
        </motion.div>
        <motion.button
          type="button"
          aria-label="Dismiss notification"
          onClick={handleDismiss}
          className="ml-4 text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100 focus:outline-none"
          whileHover={{ rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          transition={{ duration: 0.2 }}
        >
          <X className="h-4 w-4" />
        </motion.button>
      </motion.div>
    </motion.div>
  );
};

/**
 * NotificationProvider Component
 *
 * Manages multiple notifications in a stack
 */
export const NotificationProvider = ({ children }) => {
  // State to hold all notifications
  const [notifications, setNotifications] = useState([]);
  const nextId = useRef(0);
  const notificationLimit = useRef(5); // Maximum number of notifications to show at once

  // Add a new notification
  const addNotification = useCallback((notification) => {
    // A timestamp would collide for notifications added in the same tick
    const id = ++nextId.current;
    setNotifications((prev) => {
      if (prev.length >= notificationLimit.current) {
        return [...prev.slice(1), { ...notification, id }];
      }
      return [...prev, { ...notification, id }];
    });
    return id;
  }, []);

  const removeNotification = useCallback((id) => {
    setNotifications((prev) =>
      prev.filter((notification) => notification.id !== id),
    );
  }, []);

  const contextValue = useMemo(
    () => ({ addNotification, removeNotification }),
    [addNotification, removeNotification],
  );

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
      <div className="fixed inset-x-4 bottom-6 z-[45] space-y-3 flex flex-col items-center pointer-events-none">
        <AnimatePresence>
          {notifications.map((notification) => (
            <div key={notification.id} className="pointer-events-auto">
              <Notification
                {...notification}
                onDismiss={() => removeNotification(notification.id)}
              />
            </div>
          ))}
        </AnimatePresence>
      </div>
    </NotificationContext.Provider>
  );
};

// Create a notification context
export const NotificationContext = React.createContext({
  addNotification: () => {},
  removeNotification: () => {},
});

// Custom hook to use notifications
export const useNotification = () => {
  const { addNotification, removeNotification } = React.useContext(NotificationContext);

  return useMemo(
    () => ({
      notify: (message, options = {}) =>
        addNotification({ message, ...options }),
      success: (message, options = {}) =>
        addNotification({ message, type: "success", duration: 5000, ...options }),
      error: (message, options = {}) =>
        addNotification({ message, type: "error", duration: 10000, ...options }),
      warning: (message, options = {}) =>
        addNotification({ message, type: "warning", duration: 7000, ...options }),
      info: (message, options = {}) =>
        addNotification({ message, type: "info", duration: 5000, ...options }),
      dismiss: (id) => removeNotification(id),
    }),
    [addNotification, removeNotification],
  );
};

export default Notification;

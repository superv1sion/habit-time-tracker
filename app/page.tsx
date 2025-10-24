'use client'

import { useState, useEffect } from 'react'
import { Analytics } from "@vercel/analytics/next"

interface Habit {
    id: string
    name: string
    createdAt: number
    color: 'green' | 'yellow' | 'red' | 'black'
    achievements: {
        oneDay: boolean
        oneWeek: boolean
        oneMonth: boolean
    }
    archived: boolean
    archivedAt?: number
}

export default function Home() {
    const [habits, setHabits] = useState<Habit[]>([])
    const [newHabitName, setNewHabitName] = useState('')
    const [showArchiveModal, setShowArchiveModal] = useState(false)
    const [habitToArchive, setHabitToArchive] = useState<string | null>(null)
    const [showArchivedHabits, setShowArchivedHabits] = useState(false)
    const [showDeleteModal, setShowDeleteModal] = useState(false)
    const [habitToDelete, setHabitToDelete] = useState<string | null>(null)
    const [currentTime, setCurrentTime] = useState(Date.now())
    const [isLoaded, setIsLoaded] = useState(false)
    const [isPWA, setIsPWA] = useState(false)
    const [selectedColor, setSelectedColor] = useState<'green' | 'yellow' | 'red' | 'black'>('green')

    // Load habits from localStorage on component mount
    useEffect(() => {
        const storedHabits = localStorage.getItem('habits')
        if (storedHabits) {
            try {
                const parsedHabits = JSON.parse(storedHabits)
                setHabits(parsedHabits)
            } catch (error) {
                console.error('Error parsing stored habits:', error)
            }
        }
        setIsLoaded(true)
    }, [])

    // Save habits to localStorage whenever habits change (but only after initial load)
    useEffect(() => {
        if (isLoaded) {
            localStorage.setItem('habits', JSON.stringify(habits))
        }
    }, [habits, isLoaded])

    // Update current time every second for real-time display
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(Date.now())
        }, 1000)

        return () => clearInterval(interval)
    }, [])

    // Update achievements for all habits periodically
    useEffect(() => {
        const updateAchievements = () => {
            setHabits(prevHabits =>
                prevHabits.map(habit => ({
                    ...habit,
                    achievements: calculateAchievements(habit.createdAt)
                }))
            )
        }

        // Update immediately
        updateAchievements()

        // Update every minute to check for new achievements
        const interval = setInterval(updateAchievements, 60000)

        return () => clearInterval(interval)
    }, [])

    // Detect if app is running as PWA (standalone mode)
    useEffect(() => {
        const checkPWA = () => {
            // Check if running in standalone mode (PWA)
            const isStandalone = window.matchMedia('(display-mode: standalone)').matches

            // Also check for iOS Safari in standalone mode
            const isIOSStandalone = (window.navigator as any).standalone === true

            setIsPWA(isStandalone || isIOSStandalone)
        }

        // Check immediately
        checkPWA()

        // Listen for changes in display mode (in case user switches between browser and standalone)
        const mediaQuery = window.matchMedia('(display-mode: standalone)')
        const handleChange = () => checkPWA()

        mediaQuery.addEventListener('change', handleChange)

        return () => {
            mediaQuery.removeEventListener('change', handleChange)
        }
    }, [])

    const calculateAchievements = (createdAt: number) => {
        const diff = Date.now() - createdAt
        const days = Math.floor(diff / (1000 * 60 * 60 * 24))

        return {
            oneDay: days >= 1,
            oneWeek: days >= 7,
            oneMonth: days >= 30
        }
    }

    const addHabit = () => {
        if (newHabitName.trim()) {
            const newHabit: Habit = {
                id: Date.now().toString(),
                name: newHabitName.trim(),
                createdAt: Date.now(),
                color: selectedColor,
                achievements: {
                    oneDay: false,
                    oneWeek: false,
                    oneMonth: false
                },
                archived: false
            }
            setHabits([...habits, newHabit])
            setNewHabitName('')
        }
    }

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            addHabit()
        }
    }

    const openArchiveModal = (habitId: string) => {
        setHabitToArchive(habitId)
        setShowArchiveModal(true)
    }

    const closeArchiveModal = () => {
        setShowArchiveModal(false)
        setHabitToArchive(null)
    }

    const confirmArchive = () => {
        if (habitToArchive) {
            setHabits(habits.map(habit =>
                habit.id === habitToArchive
                    ? { ...habit, archived: true, archivedAt: Date.now() }
                    : habit
            ))
            closeArchiveModal()
        }
    }

    const openDeleteModal = (habitId: string) => {
        setHabitToDelete(habitId)
        setShowDeleteModal(true)
    }

    const closeDeleteModal = () => {
        setShowDeleteModal(false)
        setHabitToDelete(null)
    }

    const confirmDelete = () => {
        if (habitToDelete) {
            setHabits(habits.filter(habit => habit.id !== habitToDelete))
            closeDeleteModal()
        }
    }

    const formatDuration = (createdAt: number, endTime?: number) => {
        const diff = (endTime || currentTime) - createdAt

        const years = Math.floor(diff / (1000 * 60 * 60 * 24 * 365))
        const months = Math.floor((diff % (1000 * 60 * 60 * 24 * 365)) / (1000 * 60 * 60 * 24 * 30))
        const days = Math.floor((diff % (1000 * 60 * 60 * 24 * 30)) / (1000 * 60 * 60 * 24))
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
        const seconds = Math.floor((diff % (1000 * 60)) / 1000)

        // Format time as HH:MM:SS
        const formatTime = (h: number, m: number, s: number) => {
            return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
        }

        if (years > 0) {
            const yearText = years === 1 ? 'year' : 'years'
            const monthText = months === 1 ? 'month' : 'months'
            const dayText = days === 1 ? 'day' : 'days'
            return `${years} ${yearText} ${months} ${monthText} ${days} ${dayText} ${formatTime(hours, minutes, seconds)}`
        } else if (months > 0) {
            const monthText = months === 1 ? 'month' : 'months'
            const dayText = days === 1 ? 'day' : 'days'
            return `${months} ${monthText} ${days} ${dayText} ${formatTime(hours, minutes, seconds)}`
        } else if (days > 0) {
            const dayText = days === 1 ? 'day' : 'days'
            return `${days} ${dayText} ${formatTime(hours, minutes, seconds)}`
        } else {
            return formatTime(hours, minutes, seconds)
        }
    }

    const getColorScheme = (color: 'green' | 'yellow' | 'red' | 'black') => {
        switch (color) {
            case 'green':
                return {
                    background: 'bg-green-100 dark:bg-green-900',
                    text: 'text-green-900 dark:text-green-100',
                    timeText: 'text-green-700 dark:text-green-300',
                    deleteButton: 'text-black hover:text-gray-800 hover:bg-gray-100 dark:text-white dark:hover:text-gray-200 dark:hover:bg-gray-700/50',
                    starColor: 'text-yellow-500 dark:text-yellow-400'
                }
            case 'yellow':
                return {
                    background: 'bg-yellow-100 dark:bg-yellow-900',
                    text: 'text-yellow-900 dark:text-yellow-100',
                    timeText: 'text-yellow-700 dark:text-yellow-300',
                    deleteButton: 'text-black hover:text-gray-800 hover:bg-gray-100 dark:text-white dark:hover:text-gray-200 dark:hover:bg-gray-700/50',
                    starColor: 'text-yellow-600 dark:text-yellow-500'
                }
            case 'red':
                return {
                    background: 'bg-red-100 dark:bg-red-900',
                    text: 'text-red-900 dark:text-red-100',
                    timeText: 'text-red-700 dark:text-red-300',
                    deleteButton: 'text-black hover:text-gray-800 hover:bg-gray-100 dark:text-white dark:hover:text-gray-200 dark:hover:bg-gray-700/50',
                    starColor: 'text-yellow-500 dark:text-yellow-400'
                }
            case 'black':
                return {
                    background: 'bg-gray-800 dark:bg-gray-900',
                    text: 'text-gray-100 dark:text-gray-200',
                    timeText: 'text-gray-300 dark:text-gray-400',
                    deleteButton: 'text-white hover:text-gray-200 hover:bg-gray-700/50',
                    starColor: 'text-yellow-400 dark:text-yellow-300'
                }
            default:
                return {
                    background: 'bg-gray-50 dark:bg-gray-700',
                    text: 'text-gray-900 dark:text-white',
                    timeText: 'text-blue-300 dark:text-blue-200',
                    deleteButton: 'text-black hover:text-gray-800 hover:bg-gray-100 dark:text-white dark:hover:text-gray-200 dark:hover:bg-gray-700/50',
                    starColor: 'text-yellow-500 dark:text-yellow-400'
                }
        }
    }

    const StarIcon = ({ filled, className }: { filled: boolean; className: string }) => (
        <svg
            className={className}
            fill={filled ? "currentColor" : "none"}
            stroke="currentColor"
            viewBox="0 0 24 24"
        >
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
            />
        </svg>
    )

    return (
        <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4 relative">
            {isPWA && (
                <button
                    onClick={() => window.location.reload()}
                    className="absolute top-4 right-4 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 p-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105 z-10"
                    title="Refresh page"
                >
                    <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                        />
                    </svg>
                </button>
            )}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                        Habit Time Tracker
                    </h1>
                </div>

                {/* Add Habit Form */}
                <div className="mb-8">
                    <div className="flex gap-2 mb-4">
                        <input
                            type="text"
                            value={newHabitName}
                            onChange={(e) => setNewHabitName(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Enter habit name..."
                            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        />
                        <button
                            onClick={addHabit}
                            disabled={!newHabitName.trim()}
                            className="px-6 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors duration-200"
                        >
                            Add
                        </button>
                    </div>

                    {/* Color Palette */}
                    <div className="mb-4">
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Choose card color:</p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setSelectedColor('green')}
                                className={`w-10 h-8 rounded-lg border-2 transition-all duration-200 ${selectedColor === 'green'
                                    ? 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-gray-800'
                                    : 'ring-1 ring-gray-300 dark:ring-gray-600'
                                    }`}
                                style={{ backgroundColor: '#10b981' }}
                                title="Green"
                            />
                            <button
                                onClick={() => setSelectedColor('yellow')}
                                className={`w-10 h-8 rounded-lg border-2 transition-all duration-200 ${selectedColor === 'yellow'
                                    ? 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-gray-800'
                                    : 'ring-1 ring-gray-300 dark:ring-gray-600'
                                    }`}
                                style={{ backgroundColor: '#f59e0b' }}
                                title="Yellow"
                            />
                            <button
                                onClick={() => setSelectedColor('red')}
                                className={`w-10 h-8 rounded-lg border-2 transition-all duration-200 ${selectedColor === 'red'
                                    ? 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-gray-800'
                                    : 'ring-1 ring-gray-300 dark:ring-gray-600'
                                    }`}
                                style={{ backgroundColor: '#ef4444' }}
                                title="Red"
                            />
                            <button
                                onClick={() => setSelectedColor('black')}
                                className={`w-10 h-8 rounded-lg border-2 transition-all duration-200 ${selectedColor === 'black'
                                    ? 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-gray-800'
                                    : 'ring-1 ring-gray-300 dark:ring-gray-600'
                                    }`}
                                style={{ backgroundColor: '#374151' }}
                                title="Black"
                            />
                        </div>
                    </div>
                </div>

                {/* Active Habits List */}
                <div className="space-y-4">
                    {habits.filter(habit => !habit.archived).length === 0 ? (
                        <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                            No active habits yet. Add your first habit above!
                        </p>
                    ) : (
                        habits.filter(habit => !habit.archived).sort((a, b) => b.createdAt - a.createdAt).map((habit) => {
                            const colorScheme = getColorScheme(habit.color)
                            return (
                                <div
                                    key={habit.id}
                                    className={`${colorScheme.background} rounded-lg p-4 flex items-center justify-between`}
                                >
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className={`font-semibold ${colorScheme.text}`}>
                                                {habit.name}
                                            </h3>
                                            <div className="flex gap-1">
                                                <StarIcon
                                                    filled={habit.achievements.oneDay}
                                                    className={`w-4 h-4 ${colorScheme.starColor}`}
                                                />
                                                <StarIcon
                                                    filled={habit.achievements.oneWeek}
                                                    className={`w-4 h-4 ${colorScheme.starColor}`}
                                                />
                                                <StarIcon
                                                    filled={habit.achievements.oneMonth}
                                                    className={`w-4 h-4 ${colorScheme.starColor}`}
                                                />
                                            </div>
                                        </div>
                                        <p className={`text-lg font-bold ${colorScheme.timeText}`}>
                                            Running for: <br />{formatDuration(habit.createdAt)}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => openArchiveModal(habit.id)}
                                        className={`ml-4 p-2 ${colorScheme.deleteButton} rounded-lg transition-colors duration-200`}
                                        title="Stop habit"
                                    >
                                        <svg
                                            className="w-5 h-5"
                                            fill="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <rect x="6" y="4" width="4" height="16" rx="1" />
                                            <rect x="14" y="4" width="4" height="16" rx="1" />
                                        </svg>
                                    </button>
                                </div>
                            )
                        })
                    )}
                </div>

                {/* Archived Habits Section */}
                {habits.filter(habit => habit.archived).length > 0 && (
                    <div className="mt-8">
                        <button
                            onClick={() => setShowArchivedHabits(!showArchivedHabits)}
                            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors duration-200 mb-4"
                        >
                            <svg
                                className={`w-4 h-4 transition-transform duration-200 ${showArchivedHabits ? 'rotate-90' : ''}`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 5l7 7-7 7"
                                />
                            </svg>
                            <span className="font-medium">
                                Archived Habits ({habits.filter(habit => habit.archived).length})
                            </span>
                        </button>

                        {showArchivedHabits && (
                            <div className="space-y-4">
                                {habits.filter(habit => habit.archived).map((habit) => {
                                    const colorScheme = getColorScheme(habit.color)
                                    return (
                                        <div
                                            key={habit.id}
                                            className={`${colorScheme.background} rounded-lg p-4 flex items-center justify-between opacity-75`}
                                        >
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h3 className={`font-semibold ${colorScheme.text}`}>
                                                        {habit.name}
                                                    </h3>
                                                    <div className="flex gap-1">
                                                        <StarIcon
                                                            filled={habit.achievements.oneDay}
                                                            className={`w-4 h-4 ${colorScheme.starColor}`}
                                                        />
                                                        <StarIcon
                                                            filled={habit.achievements.oneWeek}
                                                            className={`w-4 h-4 ${colorScheme.starColor}`}
                                                        />
                                                        <StarIcon
                                                            filled={habit.achievements.oneMonth}
                                                            className={`w-4 h-4 ${colorScheme.starColor}`}
                                                        />
                                                    </div>
                                                </div>
                                                <p className={`text-sm ${colorScheme.timeText}`}>
                                                    Ran for: {habit.archivedAt ? formatDuration(habit.createdAt, habit.archivedAt) : formatDuration(habit.createdAt)}
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => openDeleteModal(habit.id)}
                                                className={`ml-4 p-2 ${colorScheme.deleteButton} rounded-lg transition-colors duration-200`}
                                                title="Delete permanently"
                                            >
                                                <svg
                                                    className="w-5 h-5"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                                    />
                                                </svg>
                                            </button>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Archive Confirmation Modal */}
            {showArchiveModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-sm w-full animate-in zoom-in-95 duration-200">
                        {(() => {
                            const habit = habits.find(h => h.id === habitToArchive)
                            if (!habit) return null

                            const colorScheme = getColorScheme(habit.color)
                            const achievedStars = [
                                habit.achievements.oneDay,
                                habit.achievements.oneWeek,
                                habit.achievements.oneMonth
                            ].filter(Boolean).length

                            return (
                                <>
                                    <div className="flex items-center gap-2 mb-4">
                                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                            {habit.name}
                                        </h3>
                                        <div className="flex gap-1">
                                            <StarIcon
                                                filled={habit.achievements.oneDay}
                                                className={`w-5 h-5 ${colorScheme.starColor}`}
                                            />
                                            <StarIcon
                                                filled={habit.achievements.oneWeek}
                                                className={`w-5 h-5 ${colorScheme.starColor}`}
                                            />
                                            <StarIcon
                                                filled={habit.achievements.oneMonth}
                                                className={`w-5 h-5 ${colorScheme.starColor}`}
                                            />
                                        </div>
                                    </div>
                                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                                        You&apos;ve been running this for <span className="font-semibold text-gray-900 dark:text-white">{formatDuration(habit.createdAt)}</span>. Stop tracking this habit?
                                    </p>
                                </>
                            )
                        })()}
                        <div className="flex gap-3">
                            <button
                                onClick={closeArchiveModal}
                                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmArchive}
                                className="flex-1 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors duration-200"
                            >
                                Stop
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-sm w-full animate-in zoom-in-95 duration-200">
                        {(() => {
                            const habit = habits.find(h => h.id === habitToDelete)
                            if (!habit) return null

                            const colorScheme = getColorScheme(habit.color)
                            const achievedStars = [
                                habit.achievements.oneDay,
                                habit.achievements.oneWeek,
                                habit.achievements.oneMonth
                            ].filter(Boolean).length

                            return (
                                <>
                                    <div className="flex items-center gap-2 mb-4">
                                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                            {habit.name}
                                        </h3>
                                        <div className="flex gap-1">
                                            <StarIcon
                                                filled={habit.achievements.oneDay}
                                                className={`w-5 h-5 ${colorScheme.starColor}`}
                                            />
                                            <StarIcon
                                                filled={habit.achievements.oneWeek}
                                                className={`w-5 h-5 ${colorScheme.starColor}`}
                                            />
                                            <StarIcon
                                                filled={habit.achievements.oneMonth}
                                                className={`w-5 h-5 ${colorScheme.starColor}`}
                                            />
                                        </div>
                                    </div>
                                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                                        This habit ran for <span className="font-semibold text-gray-900 dark:text-white">{habit.archivedAt ? formatDuration(habit.createdAt, habit.archivedAt) : formatDuration(habit.createdAt)}</span> and has been archived. Are you sure you want to delete it permanently?
                                    </p>
                                </>
                            )
                        })()}
                        <div className="flex gap-3">
                            <button
                                onClick={closeDeleteModal}
                                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDelete}
                                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors duration-200"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Analytics />
        </main>
    )
}

/**
 * Shared skill utilities for interview report processing
 * Used by both backend (interview.controller.js) and frontend (useInterview.jsx)
 */

const normalizeText = (text = "") => {
    return text
        .toString()
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
}

const normalizeToken = (token) => {
    let normalized = token.toLowerCase().replace(/[^a-z0-9]/g, "")
    if (normalized.length > 5 && normalized.endsWith("ing")) {
        normalized = normalized.slice(0, -3)
    }
    if (normalized.length > 4 && (normalized.endsWith("es") || normalized.endsWith("s"))) {
        normalized = normalized.replace(/(es|s)$/, "")
    }
    return normalized
}

const taskMatchesSkill = (taskText, skillText) => {
    const normalizedTask = normalizeText(taskText)
    const normalizedSkill = normalizeText(skillText)
    if (!normalizedSkill) return false
    if (normalizedTask.includes(normalizedSkill)) return true

    const taskWords = normalizedTask.split(" ").filter(Boolean).map(normalizeToken)
    const skillWords = normalizedSkill.split(" ").filter(Boolean).map(normalizeToken)
    if (skillWords.length === 0) return false

    const taskSet = new Set(taskWords)

    if (skillWords.every((word) => taskSet.has(word))) return true

    const matchedWords = skillWords.filter((skillWord) =>
        taskWords.some((taskWord) => taskWord === skillWord || taskWord.includes(skillWord) || skillWord.includes(taskWord))
    )

    // Require at least half of the skill words to match, with a minimum of 1.
    return matchedWords.length >= Math.max(1, Math.ceil(skillWords.length / 2))
}

const reduceSkillSeverity = (currentSeverity) => {
    if (currentSeverity === "high") return "medium"
    if (currentSeverity === "medium") return "low"
    return "low"
}

const applySkillGapReduction = (planItem, skillGaps) => {
    const combinedText = `${planItem.focus || ""} ${planItem.task || ""}`
    return skillGaps.map((gap) =>
        taskMatchesSkill(combinedText, gap.skill)
            ? { ...gap, severity: reduceSkillSeverity(gap.severity) }
            : gap
    )
}

const severityOrder = { high: 3, medium: 2, low: 1 }

const markReducedSkillGaps = (oldGaps = [], newGaps = []) => {
    const oldMap = new Map(oldGaps.map(gap => [normalizeText(gap.skill), gap.severity]))
    return (newGaps || []).map((gap) => {
        const oldSeverity = oldMap.get(normalizeText(gap.skill))
        const isReduced = oldSeverity && severityOrder[gap.severity] < severityOrder[oldSeverity]
        return { ...gap, reduced: isReduced }
    })
}

module.exports = {
    normalizeText,
    normalizeToken,
    taskMatchesSkill,
    reduceSkillSeverity,
    applySkillGapReduction,
    markReducedSkillGaps,
    severityOrder
}
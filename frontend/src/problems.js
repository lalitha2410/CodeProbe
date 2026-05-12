export const PROBLEMS = [
  {
    id: "two-sum",
    title: "Two Sum",
    difficulty: "Easy",
    tags: ["Array", "Hash Map"],
    description: `Given an array of integers nums and an integer target, return indices of the two numbers that add up to target.

Input format (2 lines):
Line 1: space-separated integers (the array)
Line 2: target integer

Print the two indices separated by a space (0-indexed, smaller index first).`,
    testCases: [
      { input: "2 7 11 15\n9", expected_output: "0 1", description: "Basic case" },
      { input: "3 2 4\n6", expected_output: "1 2", description: "Non-adjacent" },
      { input: "3 3\n6", expected_output: "0 1", description: "Duplicates" },
    ],
  },
  {
    id: "reverse-string",
    title: "Reverse a String",
    difficulty: "Easy",
    tags: ["String"],
    description: `Read a string from stdin and print it reversed.`,
    testCases: [
      { input: "hello", expected_output: "olleh", description: "Basic word" },
      { input: "racecar", expected_output: "racecar", description: "Palindrome" },
      { input: "CodeProbe", expected_output: "eborPedoC", description: "Mixed case" },
    ],
  },
  {
    id: "fizzbuzz",
    title: "FizzBuzz",
    difficulty: "Easy",
    tags: ["Math", "String"],
    description: `Read an integer N. Print numbers 1 to N.
For multiples of 3 print Fizz, multiples of 5 print Buzz, both print FizzBuzz.
Each on a new line.`,
    testCases: [
      { input: "5", expected_output: "1\n2\nFizz\n4\nBuzz", description: "First 5" },
      { input: "15", expected_output: "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz", description: "Full cycle" },
    ],
  },
  {
    id: "palindrome",
    title: "Palindrome Check",
    difficulty: "Easy",
    tags: ["String"],
    description: `Read a string. Print True if palindrome (ignore case & spaces), False otherwise.`,
    testCases: [
      { input: "racecar", expected_output: "True", description: "Simple palindrome" },
      { input: "A man a plan a canal Panama", expected_output: "True", description: "Phrase" },
      { input: "hello", expected_output: "False", description: "Not palindrome" },
    ],
  },
  {
    id: "fibonacci",
    title: "Fibonacci Sequence",
    difficulty: "Easy",
    tags: ["Math", "DP"],
    description: `Read integer N. Print first N Fibonacci numbers separated by spaces. F(1)=1, F(2)=1.`,
    testCases: [
      { input: "5", expected_output: "1 1 2 3 5", description: "First 5" },
      { input: "1", expected_output: "1", description: "Single" },
      { input: "8", expected_output: "1 1 2 3 5 8 13 21", description: "First 8" },
    ],
  },
  {
    id: "binary-search",
    title: "Binary Search",
    difficulty: "Medium",
    tags: ["Array", "Search"],
    description: `Read a sorted array and a target value. Print the index of target, or -1 if not found.

Input format (2 lines):
Line 1: space-separated sorted integers
Line 2: target integer`,
    testCases: [
      { input: "1 3 5 7 9\n7", expected_output: "3", description: "Found" },
      { input: "1 3 5 7 9\n4", expected_output: "-1", description: "Not found" },
      { input: "2\n2", expected_output: "0", description: "Single element" },
    ],
  },
  {
    id: "anagram",
    title: "Valid Anagram",
    difficulty: "Easy",
    tags: ["String", "Hash Map"],
    description: `Read two strings (one per line). Print True if they are anagrams, False otherwise.`,
    testCases: [
      { input: "anagram\nnagaram", expected_output: "True", description: "Valid anagram" },
      { input: "rat\ncar", expected_output: "False", description: "Not anagram" },
      { input: "listen\nsilent", expected_output: "True", description: "Classic pair" },
    ],
  },
  {
    id: "custom",
    title: "Custom Problem",
    difficulty: "Custom",
    tags: ["Custom"],
    description: "",
    testCases: [{ input: "", expected_output: "", description: "Test 1" }],
  },
];

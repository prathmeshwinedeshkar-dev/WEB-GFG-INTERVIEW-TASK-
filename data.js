/**
 * Official candidate dataset extracted from:
 * GeeksforGeeks Student Chapter — VIT Pune
 * Coordinator Recruitment 2026–27 · Interview Slot List
 *
 * Batch 1: Slots 01–52 (PDF Pages 1–2)
 * Batch 2: Slots 53–103 (PDF Pages 3–4)
 * Total: 103 candidates
 */

const RAW_SLOT_NAMES = [
  // Batch 1 (Slots 01–29, Page 1)
  "Roshani More",
  "Swayam Siddheshwar More",
  "Priyanshi Sachin Agarwal",
  "Nishant Tilekar",
  "Shreya",
  "Sarthak",
  "Prajwal Nakhale",
  "Khushal Mankar",
  "Mahi Rahangdale",
  "Varad Rahul Hiray",
  "Jasvant Rajendra Parhad",
  "Samarth Naik",
  "Aditya Dongare",
  "Om Suresh Pansare",
  "Sankpal Samiksha Dhanaji",
  "Om Gawande",
  "Vinit Devendra Kamble",
  "Sarthak Sandeep Mayekar",
  "Atharv Amrutkar",
  "Prachi Kamble",
  "Swaraj Nilesh Ghadekar",
  "Yash Arun Jadhao",
  "Rupam Pramod Kadaskar",
  "Rutuja Darade",
  "Sanmitra Sameer Chavan",
  "Dhani Ambule",
  "Pushkar Barmade",
  "Anand Sanket Risbud",
  "Ameya Ahuja",

  // Batch 1 (Slots 30–52, Page 2)
  "Purva Sandeep Patil",
  "Himanshu Chaudhari",
  "Aditya Taklikar",
  "Arnav Datar",
  "Ekansh Sharma",
  "Anuj Rajendra Wamane",
  "Shreeyash Rahul Solunke",
  "Avani Warudkar",
  "Ilesh Potdar",
  "Krishna Samadhan Badgujar",
  "Sandeep K",
  "Anirudh Anbhule",
  "Muhammed Kaif Imran Kachhi",
  "Parigha Dadhe",
  "Pratik Jundre",
  "Atharv Naik",
  "Pulkit Mali",
  "Parth Rokade",
  "Anushka Polawar",
  "Prathmesh Winedeshkar",
  "Piyush Vibhute",
  "Arjun Bhalerao",
  "Sai Bhure",

  // Batch 2 (Slots 53–82, Page 3)
  "Ram Dabhadkar",
  "Rohan Shende",
  "Yash Amol Patil",
  "Aryan Pangal",
  "Aryan Pande",
  "Varad Gajanan Pabitwar",
  "Samyak Pophali",
  "Siddharth Vishal Lohote",
  "Janvi G",
  "Bhavesh Nitin Waykole",
  "Jayditya Kiran Mane",
  "Yash Godwani",
  "Sarthak Gubre",
  "Tanishqraj Patil",
  "Shivam Mishra",
  "Janhavi Pankaj Gavhale",
  "Aditi Parkhi",
  "Ojaswi Jondhale",
  "Pritika Gopinath",
  "Atharva Ulhas Aundhe",
  "Sarvesh Gaikwad",
  "Satvi Gupta",
  "Malhar Borate",
  "Sarthak Kharad",
  "Rishabh Bavistale",
  "Pawanpreet Singh Dathe",
  "Prutha Patil",
  "Vedangi Sunil Garole",
  "Siddhant Santosh Ambesange",
  "Aarohi Sutavani",

  // Batch 2 (Slots 83–103, Page 4)
  "Ojas Toke",
  "Khushi Rajani",
  "Paridhi",
  "Sharvari Vinayak Girdhari",
  "Khem Barde",
  "Darpan Kumre",
  "Siddharth Sreekumar",
  "Vedant Narvekar",
  "Vedant Shivaji Gunde",
  "Soham Rajaram Shingade",
  "Gargi Pate",
  "Gauri Anil Pagar",
  "Dhanashri Kute",
  "Arya Patil",
  "Rehan Tadavi",
  "Pavan Tilkram Morya",
  "Prathmesh Chaudhari",
  "Chaitanya Bhise",
  "Dnyaneshwari Pagire",
  "Owaise Memon",
  "Shruti Pardeshi"
];

function createInitialCandidates() {
  return RAW_SLOT_NAMES.map((name, index) => {
    const slot = index + 1;
    return {
      id: `slot-${slot}`,
      slot,
      name,
      batch: slot <= 52 ? 1 : 2,
      status: "waiting", // "waiting" | "in-progress" | "completed" | "absent"
      rating: 0,
      notes: "",
      durationSeconds: 0,
      isCustom: false
    };
  });
}

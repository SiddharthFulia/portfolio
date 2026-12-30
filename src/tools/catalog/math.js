export default [
  { slug: "split-bill", name: "Split a bill", about: "What everybody pays, with the tip and a round number if you like.", kit: "math/money", words: "tip restaurant share friends divide", star: true },

  // Percentages and proportions
  { slug: "percentage-calculator", name: "Percentage calculator", short: "Percentages", about: "Six questions about percent, each answered with a picture of the part and the whole.", kit: "math/percent", words: "percent of increase decrease change difference share", star: true },
  { slug: "discount-calculator", name: "Discount calculator", about: "The price after one or two discounts, and what they really come to together.", kit: "math/percent", words: "sale percent off price reduced bargain", also: ["business"] },
  { slug: "add-or-remove-tax", name: "Add or take away tax", about: "From the price without tax to the price with it, and back, at the rate you write.", kit: "math/percent", words: "vat gst sales tax net gross inclusive exclusive", also: ["business"] },
  { slug: "rule-of-three", name: "Rule of three", about: "If 4 cost 10, what do 7 cost? Also for things that shrink when others grow.", kit: "math/percent", words: "proportion proportional cross multiply inverse" },
  { slug: "ratio-calculator", name: "Ratio calculator", about: "Make a ratio simple, scale it to a size, or share out an amount by it.", kit: "math/percent", words: "aspect ratio simplify scale share divide proportion 16:9" },

  // Fractions and whole numbers
  { slug: "fraction-calculator", name: "Fraction calculator", about: "Add, subtract, multiply and divide fractions, with every step and bars to see it.", kit: "math/fractions", words: "fractions add subtract multiply divide mixed number simplify", star: true, short: "Fractions" },
  { slug: "decimal-to-fraction", name: "Decimal to fraction", about: "0.375 is 3/8. Works for repeating decimals like 0.(3) too, and is exact.", kit: "math/fractions", words: "convert decimals reduce simplify fraction repeating" },
  { slug: "prime-factors", name: "Prime numbers and factors", about: "Is it a prime number? If not, a tree shows what it is made of, with all divisors.", kit: "math/fractions", words: "prime check factorization factor tree divisors divisible" },
  { slug: "gcd-and-lcm", name: "GCD and LCM", about: "Greatest common divisor and least common multiple, with steps and the shared primes drawn.", kit: "math/fractions", words: "greatest common divisor least common multiple hcf gcf highest factor smallest" },

  // Numbers
  { slug: "round-numbers", name: "Round numbers", about: "To decimals, to significant digits or to the nearest 5, by five rules side by side.", kit: "math/numbers", words: "rounding significant figures decimals bankers half even up down nearest" },
  { slug: "scientific-notation", name: "Scientific notation", about: "From 0.0000456 to 4.56 × 10⁻⁵ and back, with the point walking its places.", kit: "math/numbers", words: "standard form exponent engineering e notation powers of ten" },
  { slug: "powers-and-roots", name: "Powers and roots", about: "Any number to any power, and any root of it, exact as long as it fits.", kit: "math/numbers", words: "exponent square root cube root squared cubed nth root" },
  { slug: "logarithm-calculator", name: "Logarithm calculator", about: "Log to base 10, e, 2 or your own, on its curve.", kit: "math/numbers", words: "log ln natural logarithm antilog base" },
  { slug: "permutations-and-combinations", name: "Permutations and combinations", about: "How many ways to choose or to line up, with or without repeats.", kit: "math/numbers", words: "ncr npr factorial choose arrange binomial order" },
  { slug: "number-sequences", name: "Fibonacci and other sequences", about: "Fibonacci, primes, squares, triangle numbers and your own, as a list and a drawing.", kit: "math/numbers", words: "fibonacci sequence series arithmetic geometric progression primes triangular golden spiral" },

  // Algebra
  { slug: "solve-equation", name: "Solve an equation", about: "Write it as you would on paper: every solution, where the two sides meet, and a check.", kit: "math/algebra", words: "equation solver linear x unknown cubic polynomial algebra" },
  { slug: "quadratic-equation", name: "Quadratic equation", about: "Both solutions of ax² + bx + c = 0, exact and as decimals, with the curve and the steps.", kit: "math/algebra", words: "quadratic formula parabola discriminant vertex abc roots" },
  { slug: "system-of-equations", name: "System of equations", about: "Two or more equations with as many unknowns, solved exactly, with lines that cross.", kit: "math/algebra", words: "simultaneous linear equations gauss elimination unknowns" },
  { slug: "matrix-calculator", name: "Matrix calculator", about: "Multiply, add, invert, determinant, rank and eigenvalues, with exact fractions.", kit: "math/algebra", words: "matrices determinant inverse transpose rref eigenvalue rank" },
  { slug: "complex-numbers", name: "Complex numbers", about: "Add, multiply, divide and raise to powers, with the arrows in the plane.", kit: "math/algebra", words: "imaginary i polar argument modulus conjugate" },

  // Shapes and points
  { slug: "triangle-calculator", name: "Triangle calculator", about: "Any three of its sides and angles give the rest, with the triangle drawn to scale.", kit: "math/geometry", words: "triangle solver sides angles area law of sines cosines heron", star: true },
  { slug: "pythagoras-calculator", name: "Pythagoras calculator", about: "The missing side of a right triangle, with the squares on its sides.", kit: "math/geometry", words: "pythagorean theorem hypotenuse right triangle" },
  { slug: "circle-calculator", name: "Circle calculator", about: "From radius, diameter, edge or area to all the others, and to a slice of the circle.", kit: "math/geometry", words: "circumference radius diameter area pi sector arc segment" },
  { slug: "area-calculator", name: "Area calculator", about: "Eight flat shapes with their measures drawn in: area, edge and diagonals.", kit: "math/shapes", words: "square metres rectangle trapezoid ellipse ring hexagon polygon perimeter surface" },
  { slug: "volume-calculator", name: "Volume calculator", about: "Eight bodies, from box to ring: volume, litres and surface.", kit: "math/shapes", words: "cubic cylinder cone sphere pyramid litres capacity tank surface area" },
  { slug: "distance-and-slope", name: "Distance and slope", about: "Between two points: distance, slope, angle, the middle and the line through both.", kit: "math/points", words: "gradient midpoint line equation coordinates two points steepness" },
  { slug: "vector-calculator", name: "Vector calculator", about: "Sum, length, angle, dot and cross product of two vectors, drawn as arrows.", kit: "math/points", words: "dot product cross product magnitude unit vector projection angle" },

  // Statistics
  { slug: "average-calculator", name: "Average calculator", about: "Mean, median, mode and quarters of a list, with every value on a line.", kit: "math/stats", words: "mean median mode average range quartile geometric", star: true, also: ["data"] },
  { slug: "standard-deviation", name: "Standard deviation", about: "How far a list spreads around its mean, for a sample or for everybody, with steps.", kit: "math/stats", words: "variance spread sigma sample population statistics", also: ["data"] },
  { slug: "normal-distribution", name: "Normal distribution", about: "The share below, above or between values on the bell curve, and the value for a share.", kit: "math/stats", words: "bell curve z score gaussian probability percentile p value" },
  { slug: "confidence-interval", name: "Confidence interval", about: "How far off a mean or a share from a sample can be.", kit: "math/stats", words: "margin of error mean proportion t wilson sample survey" },
  { slug: "sample-size", name: "Sample size", about: "How many people to ask so that a survey is only a few points off.", kit: "math/stats", words: "survey margin of error poll respondents population" },
  { slug: "correlation-and-regression", name: "Correlation and regression", about: "Do two columns go together? The points, the best line, r, r² and a forecast.", kit: "math/stats", words: "scatter linear regression pearson trend line best fit r squared", also: ["data"] },

  // Chance
  { slug: "chance-calculator", name: "Chance calculator", about: "Something happens 5% of the time: how likely is it in 20 tries, and how many tries until it does?", kit: "math/chance", words: "probability binomial odds at least once tries luck", short: "Chance" },
  { slug: "dice-odds", name: "Dice odds", about: "The chance of every sum with up to twenty dice of any kind.", kit: "math/chance", words: "probability d20 d6 roll sum pips" },
  { slug: "card-draw-odds", name: "Card draw odds", about: "The chance to have the card you need in your hand, for any deck.", kit: "math/chance", words: "probability deck hypergeometric poker hand ace trading cards" },
  { slug: "lottery-odds", name: "Lottery odds", about: "The chance to win any lottery, and how many years that takes.", kit: "math/chance", words: "jackpot probability win 6 of 49 numbers" },
  { slug: "random-number-generator", name: "Random numbers", about: "One or many between two limits, drawn fairly, with or without repeats.", kit: "math/chance", words: "random number generator rng draw raffle pick", star: true },

  // Dates
  { slug: "days-between-dates", name: "Days between dates", about: "Days, weeks, months and working days between two dates.", kit: "math/dates", words: "date difference how many days duration count", star: true },
  { slug: "add-days-to-date", name: "Add days to a date", about: "What date is 90 days from now? Also weeks, months, years and working days, and back.", kit: "math/dates", words: "date calculator plus minus days from today deadline after before" },
  { slug: "working-days", name: "Working days", about: "Working days between two dates, without weekends, public holidays and your own days off.", kit: "math/dates", words: "business days weekdays networkdays bank holidays federal office" },
  { slug: "age-calculator", name: "Age calculator", about: "The exact age in years, months and days, on any day, and a life drawn in weeks.", kit: "math/dates", words: "how old birthday date of birth years months days", star: true },
  { slug: "birthday-facts", name: "Birthday facts", about: "The weekday you were born on, the moon that night, and round days still to come.", kit: "math/dates", words: "born star sign zodiac billion seconds 10000 days" },
  { slug: "week-number", name: "Week number", about: "The number of the week for a date, and the days of any week.", kit: "math/dates", words: "calendar week iso kw what week is it" },
  { slug: "day-of-the-week", name: "Day of the week", about: "Which weekday any date was or will be, with its month.", kit: "math/dates", words: "weekday what day was date monday sunday" },
  { slug: "leap-years", name: "Leap years", about: "Is it a leap year, why, and which ones come next.", kit: "math/dates", words: "29 february 366 days gregorian" },

  // Units
  { slug: "unit-converter", name: "Unit converter", about: "Length, weight, temperature, area and fourteen more, both ways, with every unit at once.", kit: "math/Converter", words: "convert units measurement metric imperial length weight pressure energy speed data torque lakh acre guntha", star: true },
  { slug: "kg-to-lb", name: "Kilograms to pounds", about: "And back, on a balance, with stones, ounces and a table.", kit: "math/units", words: "kg to lb lbs weight convert pounds to kilograms kilos stone" },
  { slug: "cm-to-feet", name: "Centimetres to feet and inches", about: "Your height the other way, drawn beside a ruler.", kit: "math/units", words: "cm to feet inches height convert foot ft in how tall" },
  { slug: "celsius-to-fahrenheit", name: "Celsius to Fahrenheit", about: "And back, on two thermometers side by side, with the points to remember.", kit: "math/units", words: "c to f temperature degrees convert kelvin oven fever" },
  { slug: "km-to-miles", name: "Kilometres to miles", about: "And back, on a road with both kinds of posts, and the distances of races.", kit: "math/units", words: "km to mi distance convert miles to kilometers marathon" },
  { slug: "inches-to-cm", name: "Inches to centimetres", about: "And back, to a sixteenth of an inch as on a ruler.", kit: "math/units", words: "inch to cm mm convert screen fraction ruler centimeters" },
  { slug: "litres-to-gallons", name: "Litres to gallons", about: "American and British gallons, and back.", kit: "math/units", words: "l to gal liters volume convert uk us pints" },
  { slug: "kmh-to-mph", name: "Km/h to mph", about: "Speed limits and wind, and back, with knots and metres a second.", kit: "math/units", words: "speed convert kph miles per hour knots" },
  { slug: "square-metres-to-square-feet", name: "Square metres to square feet", about: "The size of a flat or a plot, and back, also in square yards.", kit: "math/units", words: "sqm to sqft area m2 ft2 flat plot carpet gaj" },
  { slug: "kw-to-hp", name: "Kilowatts to horsepower", about: "And back, for both kinds of horsepower.", kit: "math/units", words: "kw to hp ps bhp engine power convert" },
  { slug: "mpg-to-litres-per-100-km", name: "Mpg to litres per 100 km", about: "Fuel use both ways, with km per litre, as it is given in India.", kit: "math/units", words: "fuel economy consumption mileage kmpl convert" },
  { slug: "cups-to-grams", name: "Cups to grams", about: "Flour, sugar, butter and more: cups, spoons, millilitres and grams, both ways.", kit: "math/sizes", words: "cooking baking recipe convert tablespoon teaspoon ounces ml kitchen measures" },
  { slug: "shoe-sizes", name: "Shoe size converter", about: "EU, UK and US sizes from one another or from the length of your foot.", kit: "math/sizes", words: "shoes europe american british men women cm foot japan india" },
  { slug: "clothes-sizes", name: "Clothes size converter", about: "Women's and men's sizes and collars between countries, with the body measures behind them.", kit: "math/sizes", words: "clothing dress jacket shirt collar eu us uk size chart bust chest waist" },

  // Time
  { slug: "time-zone-converter", name: "Time zones and meeting planner", short: "Time zones", about: "The day in several cities under one another, with the hours at which everybody is at work.", kit: "math/Zones", words: "time zone converter meeting planner world time difference ist est gmt utc pst overlap", star: true },
  { slug: "world-clock", name: "World clock", about: "Clocks for the cities you choose, running to the second.", kit: "math/Zones", words: "time now in cities clocks current time international" },
  { slug: "hours-between-times", name: "Hours between two times", about: "From start to end without the break, over midnight too, for the day and the week.", kit: "math/hours", words: "hours worked calculator time difference shift start end break work pay", also: ["business"] },
  { slug: "add-times", name: "Add up hours and minutes", about: "A list of times in any spelling, added to one sum and to decimal hours.", kit: "math/hours", words: "time calculator sum total hours minutes seconds decimal hours subtract" },
  { slug: "countdown-to-date", name: "Countdown to a date", about: "Days, hours, minutes and seconds until a day that matters, or since one.", kit: "math/Clocks", words: "days until how long till new year birthday wedding exam event since" },
  { slug: "stopwatch", name: "Stopwatch", about: "With laps, the fastest and the slowest marked. It goes on when you reload the page.", kit: "math/Clocks", words: "lap timer chronometer time seconds hundredths" },
  { slug: "online-timer", name: "Timer", about: "Set the minutes, and it rings on time, also while you are in another tab.", kit: "math/Timers", words: "countdown timer minutes egg kitchen alarm ring 5 minute 10 minute", star: true },
  { slug: "pomodoro-timer", name: "Pomodoro timer", about: "Work and breaks in turns, with the lengths you like.", kit: "math/Timers", words: "focus 25 minutes study productivity break tomato concentration" },
  { slug: "interval-timer", name: "Interval timer", about: "Rounds of work and rest for training, with a sound at every change.", kit: "math/Timers", words: "tabata hiit workout rounds rest boxing emom circuit gym" },
  { slug: "metronome", name: "Metronome", about: "A steady beat from 20 to 300, with bars and triplets, or tap the tempo of a song.", kit: "math/Metronome", words: "bpm tap tempo beat music practice click rhythm" },
  { slug: "sunrise-sunset", name: "Sunrise and sunset", about: "When the sun rises and sets on any day, in 65 cities or at your own coordinates.", kit: "math/sky", words: "sun times golden hour dawn dusk day length daylight twilight solar noon" },
  { slug: "moon-phase", name: "Moon phase", about: "How the moon looks on any evening, with the next full and new moons to the minute.", kit: "math/sky", words: "full moon new moon tonight lunar quarter crescent calendar purnima amavasya" },

  // Money
  { slug: "loan-calculator", name: "Loan calculator", about: "What you pay each month, the full plan to the cent, and what an extra payment saves.", kit: "math/loans", words: "loan repayment monthly payment interest amortization schedule car personal credit plan", star: true, also: ["business"] },
  { slug: "emi-calculator", name: "EMI calculator", about: "The monthly instalment for a loan in rupees, with every month's interest and principal.", kit: "math/loans#loanCalculator", words: "emi loan home car personal bike instalment lakh rupees principal interest bank india", preset: { sum: "1000000", rate: "8.5", years: "5", digits: "india" } },
  { slug: "mortgage-calculator", name: "Mortgage calculator", about: "Price, your own money and interest, with taxes and fees, to the last payment.", kit: "math/loans", words: "home loan house flat property down payment monthly interest amortization" },
  { slug: "credit-card-payoff", name: "Credit card payoff", about: "How long the debt lasts, what it costs, and what paying a little more changes.", kit: "math/loans", words: "credit card debt minimum payment interest months free revolving apr" },
  { slug: "gst-calculator", name: "GST calculator", about: "Add GST or take it out of a price, split into CGST and SGST or IGST.", kit: "math/percent", words: "gst goods and services tax india cgst sgst igst inclusive exclusive reverse 5 18 40 percent", also: ["business"] },
  { slug: "compound-interest", name: "Compound interest", about: "What savings grow to with interest on interest, year by year.", kit: "math/saving", words: "compound interest calculator savings growth fixed deposit fd rd maturity effective rate invest", star: true },
  { slug: "sip-calculator", name: "SIP calculator", about: "What a monthly investment may become, also when you raise it every year.", kit: "math/saving", words: "sip mutual fund step up monthly investment returns lakh crore wealth invest india" },
  { slug: "savings-goal", name: "Savings goal", about: "How much to put away each month, or how long it takes at your pace.", kit: "math/saving", words: "save up target money monthly how long goal trip house emergency fund" },
  { slug: "inflation-calculator", name: "Inflation calculator", about: "What things will cost in some years, and what today's money will be worth.", kit: "math/saving", words: "inflation price rise future value purchasing power cost worth years" },
  { slug: "salary-converter", name: "Salary per hour, month and year", short: "Salary converter", about: "One pay in every form, from the minute to the year.", kit: "math/living", words: "salary hourly wage annual monthly weekly daily pay convert ctc income per hour", also: ["business"] },
  { slug: "fuel-cost", name: "Fuel cost of a trip", about: "What the drive costs, for each person too, for petrol, diesel or electric cars.", kit: "math/living", words: "petrol diesel gas trip travel mileage kmpl mpg road car share cost per km ev" },
  { slug: "electricity-cost", name: "Electricity cost", about: "What your devices use and cost each month, with the hungriest at the top.", kit: "math/living", words: "electricity bill units kwh watt power appliance energy consumption fridge ac fan" },
  { slug: "unit-price-comparison", name: "Which pack is cheaper?", about: "Compares offers of different sizes by the price of the same amount.", kit: "math/living", words: "unit price comparison per kg per litre 100 g shopping supermarket better deal value" },

  // Health
  { slug: "bmi-calculator", name: "BMI calculator", about: "Body mass index on a scale, with the healthy weights for your height.", kit: "math/health", words: "bmi body mass index healthy ideal weight height overweight kg lb india asian", star: true },
  { slug: "calorie-calculator", name: "Calorie calculator", about: "What your body needs in a day, with protein, fat and carbohydrates.", kit: "math/health", words: "calories tdee bmr basal metabolic rate macros protein diet lose weight gain energy" },
  { slug: "body-fat-calculator", name: "Body fat calculator", about: "An estimate from a tape measure: neck, waist and hip.", kit: "math/health", words: "body fat percentage navy method tape lean mass" },
  { slug: "heart-rate-zones", name: "Heart rate zones", about: "Five training zones from your age and your pulse at rest.", kit: "math/training", words: "heart rate pulse zones cardio karvonen maximum training running zone 2 bpm" },
  { slug: "pace-calculator", name: "Running pace calculator", about: "Pace, speed and splits in kilometres or miles, and what they mean for other distances.", kit: "math/training", words: "pace running marathon half 10k 5k splits speed min per km mile time race" },
  { slug: "one-rep-max", name: "One rep max", about: "The most you could lift once, from a set you did, with weights for training.", kit: "math/training", words: "1rm one repetition maximum bench squat deadlift strength gym lifting epley brzycki" },
  { slug: "sleep-calculator", name: "Sleep calculator", about: "When to go to bed or get up, counted in sleep cycles.", kit: "math/training", words: "sleep cycles bedtime wake up time 90 minutes rem alarm rest" },
  { slug: "due-date-calculator", name: "Due date calculator", about: "The expected birth and the week you are in, from the last period, conception or a transfer.", kit: "math/pregnancy", words: "pregnancy due date weeks pregnant baby birth trimester ivf conception naegele", secret: true },
  { slug: "ovulation-calculator", name: "Ovulation calculator", about: "Fertile days and the next period for six cycles, as an estimate.", kit: "math/pregnancy", words: "ovulation fertile window period cycle calendar conceive next period", secret: true },

  // Home and school
  { slug: "recipe-scaler", name: "Recipe scaler", about: "Paste the ingredients and get them for more people, or for another baking tin.", kit: "math/recipes", words: "recipe scale servings portions double half ingredients cooking baking cake tin convert people", star: true },
  { slug: "paint-calculator", name: "Paint calculator", about: "How many litres for a room, without doors and windows, and which tins to buy.", kit: "math/home", words: "paint wall litres gallons coats room area emulsion distemper cost" },
  { slug: "tile-calculator", name: "Tiles and flooring", about: "How many tiles or boards for a floor or a wall, with a plan and something extra for cutting.", kit: "math/home", words: "tile calculator floor wall laminate parquet boards boxes joint grout square feet" },
  { slug: "concrete-calculator", name: "Concrete calculator", about: "Volume, bags of cement, sand, stones and water for a slab or a column.", kit: "math/home", words: "concrete cement bags sand gravel aggregate m20 m15 slab column foundation volume cubic" },
  { slug: "tv-distance", name: "TV size and distance", about: "How large the screen should be for your room, or how far away to sit.", kit: "math/home", words: "tv size viewing distance screen inches 4k sofa television projector width height 55 65" },
  { slug: "gpa-calculator", name: "GPA and CGPA calculator", about: "Your average from marks and credits, on a scale up to 4 or up to 10.", kit: "math/school", words: "gpa cgpa sgpa grade point average university college credits semester percentage marks" },
  { slug: "needed-grade", name: "What do I need in the exam?", about: "The mark that gets you to the result you want, on a line of all outcomes.", kit: "math/school", words: "final grade calculator needed exam mark score pass weight percentage goal" },
  { slug: "attendance-calculator", name: "Attendance calculator", about: "How many classes you can miss, or have to attend, to stay above 75%.", kit: "math/school", words: "attendance percentage 75 classes bunk skip college school lectures" },

  // Pages with keys, a graph and a table of their own
  { slug: "scientific-calculator", name: "Scientific calculator", about: "Type or press: brackets, roots, sines, logarithms and factorials, with all earlier results.", kit: "math/Calculator", words: "calculator scientific sin cos tan log ln sqrt power brackets degrees radians history casio maths", star: true },
  { slug: "function-plotter", name: "Function plotter", about: "Draws up to six functions, finds where they cross and turn, and moves with your finger.", kit: "math/Plotter", words: "graph graphing calculator plot function curve equation y= zeros roots extrema intersection zoom", star: true },
  { slug: "roll-dice", name: "Roll dice", about: "One to twelve dice with 4 to 100 sides, their sum, and a count of what came.", kit: "math/Throws", words: "dice roller d6 d20 d4 d8 d10 d12 d100 random rpg board game die throw" },
  { slug: "flip-a-coin", name: "Flip a coin", about: "Heads or tails, or two answers of your own, once or a hundred times.", kit: "math/Throws", words: "coin toss heads tails random decide decision yes no choose toss" },
];

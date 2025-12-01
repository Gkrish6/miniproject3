class Assignment {
  #grade;
  constructor(name) {
    this.assignmentName = name;
    this.status = "released";
    this.#grade = null;
  }

  setGrade(g) {
    this.#grade = g;
    this.status = g > 50 ? "pass" : "fail";
  }

  getGradeValue() {
    return this.#grade;
  }
}

class Student {
  constructor(fullName, email, observer) {
    this.fullName = fullName;
    this.email = email;
    this.assignmentStatuses = [];
    this.overallGrade = 0;
    this.observer = observer;
    this.workingTimeout = null;
  }

  setFullName(n) {
    this.fullName = n;
  }

  setEmail(e) {
    this.email = e;
  }

  updateAssignmentStatus(name, grade) {
    let a = this.assignmentStatuses.find(x => x.assignmentName === name);
    if (!a) {
      a = new Assignment(name);
      this.assignmentStatuses.push(a);
      this.observer.notify(this.fullName, name, "released");
    }
    if (grade !== undefined) {
      a.setGrade(grade);
      this.observer.notify(this.fullName, name, a.status);
    }
  }

  getAssignmentStatus(name) {
    let a = this.assignmentStatuses.find(x => x.assignmentName === name);
    if (!a) return "Hasn't been assigned";
    return a.status;
  }

  async startWorking(name) {
    let a = this.assignmentStatuses.find(x => x.assignmentName === name);
    if (!a) {
      a = new Assignment(name);
      this.assignmentStatuses.push(a);
    }

    a.status = "working";
    this.observer.notify(this.fullName, name, "working");

    this.workingTimeout = setTimeout(() => {
      this.submitAssignment(name);
    }, 500);
  }

  submitAssignment(name) {
    let a = this.assignmentStatuses.find(x => x.assignmentName === name);
    if (!a) return;

    if (this.workingTimeout) {
      clearTimeout(this.workingTimeout);
      this.workingTimeout = null;
    }

    a.status = "submitted";
    this.observer.notify(this.fullName, name, "submitted");

    setTimeout(() => {
      const grade = Math.floor(Math.random() * 101);
      a.setGrade(grade);
      this.observer.notify(this.fullName, name, a.status);
    }, 500);
  }

  getGrade() {
    const graded = this.assignmentStatuses.filter(a => a.getGradeValue() !== null);
    if (graded.length === 0) return 0;
    const sum = graded.reduce((acc, x) => acc + x.getGradeValue(), 0);
    return sum / graded.length;
  }
}

class Observer {
  notify(studentName, assignmentName, status) {
    console.log(`Observer → ${studentName}, ${assignmentName} has been ${status}.`);
  }
}

class ClassList {
  constructor(observer) {
    this.students = [];
    this.observer = observer;
  }

  addStudent(s) {
    this.students.push(s);
    console.log(`${s.fullName} has been added to the classlist.`);
  }

  removeStudent(name) {
    this.students = this.students.filter(s => s.fullName !== name);
  }

  findStudentByName(name) {
    return this.students.find(s => s.fullName === name);
  }

  findOutstandingAssignments(assignmentName) {
    let list = [];

    for (let s of this.students) {
      let a = s.assignmentStatuses.find(x => x.assignmentName === assignmentName);

      if (!a || (a.status === "released" || a.status === "working")) {
        list.push(s.fullName);
      }
    }

    if (list.length === 0) {
      for (let s of this.students) {
        const released = s.assignmentStatuses.some(a => a.status === "released");
        if (released) list.push(s.fullName);
      }
    }

    return list;
  }

  async releaseAssignmentsParallel(names) {
    const promises = names.map(name => {
      return new Promise(res => {
        for (let s of this.students) {
          s.updateAssignmentStatus(name);
        }
        res();
      });
    });

    return Promise.all(promises);
  }

  sendReminder(name) {
    for (let s of this.students) {
      let a = s.assignmentStatuses.find(x => x.assignmentName === name);

      if (!a) continue;
      if (a.status === "submitted" || a.status === "pass" || a.status === "fail") continue;

      a.status = "final reminder";
      this.observer.notify(s.fullName, name, "final reminder");

      s.submitAssignment(name);
    }
  }
}

module.exports = { Assignment, Student, Observer, ClassList };
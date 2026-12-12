package com.civicpulse.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "code_sequence")
public class CodeSequence {
    @Id
    private String name = "COMPLAINT";

    private long nextVal = 1001L;

    public CodeSequence() {}
    public CodeSequence(String name, long nextVal) {
        this.name = name;
        this.nextVal = nextVal;
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public long getNextVal() { return nextVal; }
    public void setNextVal(long nextVal) { this.nextVal = nextVal; }
}
